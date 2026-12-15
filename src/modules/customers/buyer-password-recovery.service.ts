import { and, eq, isNull } from "drizzle-orm";
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
} from "@/modules/identity/password";
import type { DatabaseClient } from "@/shared/db/client";
import {
  storeBuyerPasswordResets,
  storeCustomerSessions,
  storeCustomers,
  stores,
} from "@/shared/db/schema";
import {
  DomainError,
  InvalidOrExpiredActionTokenError,
  StoreUnavailableError,
} from "@/shared/domain/errors";
import { nowUtc } from "@/shared/domain/utc-date";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour UTC

/**
 * Store-Isolated Buyer Password Recovery Service (`#105` · Epic 012 `CB-04`).
 * Guarantees that buyer accounts in Store A never leak existence or mutate accounts in Store B.
 */
export class BuyerPasswordRecoveryService {
  private readonly db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  /**
   * Issues a single-use SHA-256 hashed reset token scoped strictly to `(store_id, customer_id)`.
   * Always returns a neutral confirmation message (`CB-04`); `issuedTokenForLocalDev` is returned
   * only when a matching registered buyer exists in that specific store.
   */
  public async requestBuyerPasswordReset(params: {
    storeSlug: string;
    email: string;
  }): Promise<{
    neutralMessage: string;
    issuedToken: string | null;
  }> {
    const cleanSlug = params.storeSlug.trim().toLowerCase();
    const cleanEmail = params.email.trim().toLowerCase();

    const [store] = await this.db
      .select({ id: stores.id, status: stores.status })
      .from(stores)
      .where(eq(stores.slug, cleanSlug))
      .limit(1);

    if (!store || store.status !== "ACTIVE") {
      throw new StoreUnavailableError(cleanSlug);
    }

    const neutralMessage =
      "Si existe una cuenta asociada a este correo en esta tienda, hemos generado las instrucciones para restablecer tu clave.";

    const [customer] = await this.db
      .select()
      .from(storeCustomers)
      .where(
        and(
          eq(storeCustomers.storeId, store.id),
          eq(storeCustomers.email, cleanEmail),
        ),
      )
      .limit(1);

    if (!customer || !customer.passwordHash) {
      return { neutralMessage, issuedToken: null };
    }

    const { rawToken, tokenHash } = generateOpaqueToken(24);
    const expiresAt = new Date(nowUtc().getTime() + RESET_TOKEN_TTL_MS);

    await this.db.insert(storeBuyerPasswordResets).values({
      storeId: store.id,
      customerId: customer.id,
      tokenHash,
      expiresAt,
    });

    return {
      neutralMessage,
      issuedToken: rawToken,
    };
  }

  /**
   * Consumes a valid store-scoped token, updates the buyer's `scrypt` password hash,
   * and revokes previous sessions for that buyer in that store.
   */
  public async confirmBuyerPasswordReset(params: {
    storeSlug: string;
    rawToken: string;
    newPassword: string;
  }): Promise<void> {
    if (params.newPassword.length < 8) {
      throw new DomainError(
        "WEAK_PASSWORD",
        "La nueva contraseña debe tener al menos 8 caracteres.",
        400,
      );
    }

    const cleanSlug = params.storeSlug.trim().toLowerCase();
    const [store] = await this.db
      .select({ id: stores.id, status: stores.status })
      .from(stores)
      .where(eq(stores.slug, cleanSlug))
      .limit(1);

    if (!store || store.status !== "ACTIVE") {
      throw new StoreUnavailableError(cleanSlug);
    }

    const tokenHash = sha256Hex(params.rawToken.trim());
    const [resetRow] = await this.db
      .select()
      .from(storeBuyerPasswordResets)
      .where(
        and(
          eq(storeBuyerPasswordResets.storeId, store.id),
          eq(storeBuyerPasswordResets.tokenHash, tokenHash),
          isNull(storeBuyerPasswordResets.consumedAt),
        ),
      )
      .limit(1);

    const now = nowUtc();
    if (!resetRow || resetRow.expiresAt <= now) {
      throw new InvalidOrExpiredActionTokenError();
    }

    const passwordHash = await hashPassword(params.newPassword);

    await this.db.transaction(async (tx) => {
      await tx
        .update(storeCustomers)
        .set({ passwordHash, updatedAt: now })
        .where(
          and(
            eq(storeCustomers.id, resetRow.customerId),
            eq(storeCustomers.storeId, store.id),
          ),
        );

      await tx
        .update(storeBuyerPasswordResets)
        .set({ consumedAt: now })
        .where(eq(storeBuyerPasswordResets.id, resetRow.id));

      await tx
        .update(storeCustomerSessions)
        .set({ revokedAt: now })
        .where(
          and(
            eq(storeCustomerSessions.storeId, store.id),
            eq(storeCustomerSessions.customerId, resetRow.customerId),
          ),
        );
    });
  }
}
