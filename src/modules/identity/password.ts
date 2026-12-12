import crypto from "node:crypto";
import { DomainError } from "@/shared/domain/errors";

function deriveScryptKey(
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(derivedKey);
    });
  });
}

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

/**
 * Hashes a user password using OWASP-grade Node `scrypt` parameters without C++ addon fragility.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  if (plainPassword.length < 8 || plainPassword.length > 128) {
    throw new DomainError(
      "INVALID_PASSWORD_LENGTH",
      "La contraseña debe tener entre 8 y 128 caracteres.",
      400,
    );
  }

  const salt = crypto.randomBytes(16);
  const derived = await deriveScryptKey(plainPassword, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a stored `scrypt` hash in constant time.
 */
export async function verifyPassword(
  plainPassword: string,
  storedHash: string,
): Promise<boolean> {
  if (!plainPassword || plainPassword.length > 128) return false;

  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, nStr, rStr, pStr, saltHex, expectedHex] = parts;
  const N = Number(nStr);
  const r = Number(rStr);
  const p = Number(pStr);

  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");

  const derived = await deriveScryptKey(plainPassword, salt, expected.length, {
    N,
    r,
    p,
  });

  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Generates a high-entropy URL-safe opaque token alongside its SHA-256 hex digest for DB storage.
 */
export function generateOpaqueToken(byteLength = 32): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = crypto.randomBytes(byteLength).toString("base64url");
  return {
    rawToken,
    tokenHash: sha256Hex(rawToken),
  };
}

/**
 * Computes a deterministic SHA-256 hex digest of an opaque session or action token.
 */
export function sha256Hex(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}
