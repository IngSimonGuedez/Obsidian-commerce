import crypto from "crypto";
import { eq } from "drizzle-orm";
import { generateOpaqueToken, sha256Hex } from "@/modules/identity/password";
import { AuditService } from "@/modules/platform-ops/audit.service";
import type { DatabaseClient } from "@/shared/db/client";
import { users, userTwoFactor } from "@/shared/db/schema";
import { DomainError, ResourceNotFoundError } from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Pure Node `crypto` RFC 6238 TOTP generator (HMAC-SHA1, 6 digits, 30s period).
 */
export function computeTotpCode(
  secretBase32: string,
  timestampMs: number = Date.now(),
  stepOffset: number = 0,
): string {
  const key = decodeBase32(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / 30) + stepOffset;
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);

  const hmac = crypto.createHmac("sha1", key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

function verifyTotpWindow(secretBase32: string, candidate: string): boolean {
  const normalized = candidate.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(normalized)) return false;
  const now = Date.now();
  for (const offset of [-1, 0, 1]) {
    const expected = computeTotpCode(secretBase32, now, offset);
    if (
      crypto.timingSafeEqual(
        Buffer.from(normalized, "utf8"),
        Buffer.from(expected, "utf8"),
      )
    ) {
      return true;
    }
  }
  return false;
}

export interface TwoFactorStatusView {
  readonly isEnabled: boolean;
  readonly hasPendingSetup: boolean;
  readonly backupCodesRemaining: number;
  readonly enabledAt: string | null;
  readonly lastVerifiedAt: string | null;
}

export interface TwoFactorSetupResult {
  readonly secretBase32: string;
  readonly otpauthUri: string;
  readonly backupCodes: readonly string[];
}

export class TwoFactorService {
  private readonly audit: AuditService;

  constructor(private readonly db: DatabaseClient) {
    this.audit = new AuditService(db);
  }

  async getStatus(userId: string): Promise<TwoFactorStatusView> {
    const [row] = await this.db
      .select()
      .from(userTwoFactor)
      .where(eq(userTwoFactor.userId, userId))
      .limit(1);

    if (!row) {
      return {
        isEnabled: false,
        hasPendingSetup: false,
        backupCodesRemaining: 0,
        enabledAt: null,
        lastVerifiedAt: null,
      };
    }

    return {
      isEnabled: row.isEnabled,
      hasPendingSetup: !row.isEnabled,
      backupCodesRemaining: row.backupCodesHashes.length,
      enabledAt: row.enabledAt ? row.enabledAt.toISOString() : null,
      lastVerifiedAt: row.lastVerifiedAt
        ? row.lastVerifiedAt.toISOString()
        : null,
    };
  }

  async beginSetup(userId: string): Promise<TwoFactorSetupResult> {
    const [user] = await this.db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) {
      throw new ResourceNotFoundError("Usuario no encontrado.");
    }

    const secretBase32 = encodeBase32(crypto.randomBytes(20));
    const backupCodes = Array.from({ length: 6 }, () =>
      generateOpaqueToken(5).rawToken.toUpperCase(),
    );
    const backupCodesHashes = backupCodes.map((code) => sha256Hex(code));

    await this.db
      .insert(userTwoFactor)
      .values({
        userId,
        secretBase32,
        isEnabled: false,
        backupCodesHashes,
        enabledAt: null,
        updatedAt: nowUtc(),
      })
      .onConflictDoUpdate({
        target: userTwoFactor.userId,
        set: {
          secretBase32,
          isEnabled: false,
          backupCodesHashes,
          enabledAt: null,
          updatedAt: nowUtc(),
        },
      });

    const issuer = encodeURIComponent("OBSIDIAN Commerce");
    const account = encodeURIComponent(user.email);
    const otpauthUri = `otpauth://totp/${issuer}:${account}?secret=${secretBase32}&issuer=${issuer}&digits=6&period=30`;

    return {
      secretBase32,
      otpauthUri,
      backupCodes,
    };
  }

  async confirmEnable(
    userId: string,
    code: string,
  ): Promise<TwoFactorStatusView> {
    const [row] = await this.db
      .select()
      .from(userTwoFactor)
      .where(eq(userTwoFactor.userId, userId))
      .limit(1);

    if (!row) {
      throw new DomainError(
        "TWO_FACTOR_NOT_INITIALIZED",
        "Primero debes generar un secreto de configuración 2FA.",
        400,
      );
    }

    if (!verifyTotpWindow(row.secretBase32, code)) {
      throw new DomainError(
        "INVALID_TWO_FACTOR_CODE",
        "El código TOTP de 6 dígitos es inválido o expiró.",
        401,
      );
    }

    const now = nowUtc();
    await this.db
      .update(userTwoFactor)
      .set({
        isEnabled: true,
        enabledAt: now,
        lastVerifiedAt: now,
        updatedAt: now,
      })
      .where(eq(userTwoFactor.userId, userId));

    await this.audit.record({
      actorUserId: userId,
      action: "auth.two_factor.enabled",
      entityType: "user_two_factor",
      entityId: userId,
    });

    return this.getStatus(userId);
  }

  async verifyCode(
    userId: string,
    code: string,
  ): Promise<{ verified: true; usedBackupCode: boolean }> {
    const [row] = await this.db
      .select()
      .from(userTwoFactor)
      .where(eq(userTwoFactor.userId, userId))
      .limit(1);

    if (!row || !row.isEnabled) {
      throw new DomainError(
        "TWO_FACTOR_NOT_ENABLED",
        "La verificación en dos pasos no está activa en esta cuenta.",
        400,
      );
    }

    if (verifyTotpWindow(row.secretBase32, code)) {
      await this.db
        .update(userTwoFactor)
        .set({ lastVerifiedAt: nowUtc(), updatedAt: nowUtc() })
        .where(eq(userTwoFactor.userId, userId));
      return { verified: true, usedBackupCode: false };
    }

    const normalizedBackup = code.trim().toUpperCase();
    const candidateHash = sha256Hex(normalizedBackup);
    const matchIndex = row.backupCodesHashes.indexOf(candidateHash);
    if (matchIndex === -1) {
      throw new DomainError(
        "INVALID_TWO_FACTOR_CODE",
        "Código TOTP o código de respaldo inválido.",
        401,
      );
    }

    const remaining = row.backupCodesHashes.filter((_, idx) => idx !== matchIndex);
    await this.db
      .update(userTwoFactor)
      .set({
        backupCodesHashes: remaining,
        lastVerifiedAt: nowUtc(),
        updatedAt: nowUtc(),
      })
      .where(eq(userTwoFactor.userId, userId));

    await this.audit.record({
      actorUserId: userId,
      action: "auth.two_factor.backup_code_consumed",
      entityType: "user_two_factor",
      entityId: userId,
      metadata: { remainingBackupCodes: remaining.length },
    });

    return { verified: true, usedBackupCode: true };
  }

  async disable(userId: string, code: string): Promise<TwoFactorStatusView> {
    await this.verifyCode(userId, code);
    await this.db
      .delete(userTwoFactor)
      .where(eq(userTwoFactor.userId, userId));

    await this.audit.record({
      actorUserId: userId,
      action: "auth.two_factor.disabled",
      entityType: "user_two_factor",
      entityId: userId,
    });

    return this.getStatus(userId);
  }
}
