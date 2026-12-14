import { desc, eq } from "drizzle-orm";
import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import { getRuntimeDb } from "@/shared/db/runtime";
import { storeMemberships, stores } from "@/shared/db/schema";

export interface CommercialViewerSession {
  readonly isAuthenticated: boolean;
  readonly userFullName: string | null;
  readonly primaryStoreSlug: string | null;
}

/**
 * Non-blocking SSR session resolver for public commercial pages (`CB-02`).
 * Adapts hero & pricing CTAs when an active merchant visits `/` or `/pricing`.
 */
export async function resolveCommercialViewerSession(): Promise<CommercialViewerSession> {
  try {
    const token = await readSessionTokenFromCookies();
    if (!token) {
      return {
        isAuthenticated: false,
        userFullName: null,
        primaryStoreSlug: null,
      };
    }

    const db = await getRuntimeDb();
    const session = await new AuthService(db).resolveSession(token);
    if (!session) {
      return {
        isAuthenticated: false,
        userFullName: null,
        primaryStoreSlug: null,
      };
    }

    const [firstMembership] = await db
      .select({ slug: stores.slug })
      .from(storeMemberships)
      .innerJoin(stores, eq(stores.id, storeMemberships.storeId))
      .where(eq(storeMemberships.userId, session.user.id))
      .orderBy(desc(stores.createdAt))
      .limit(1);

    return {
      isAuthenticated: true,
      userFullName: session.user.fullName,
      primaryStoreSlug: firstMembership?.slug ?? null,
    };
  } catch {
    return {
      isAuthenticated: false,
      userFullName: null,
      primaryStoreSlug: null,
    };
  }
}
