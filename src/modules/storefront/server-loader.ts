import { AuthService } from "@/modules/identity/auth.service";
import { readSessionTokenFromCookies } from "@/modules/identity/session-cookie";
import {
  StorefrontService,
  type PublicStorefrontBootstrap,
} from "@/modules/storefront/storefront.service";
import { getRuntimeDb } from "@/shared/db/runtime";

/**
 * Resolves the public storefront bootstrap for `/s/[storeSlug]/*`, safely checking
 * optional merchant cookies so store owners can preview `?preview=draft` or `DRAFT` stores.
 */
export async function loadPublicStorefrontContext(params: {
  storeSlug: string;
  previewDraft?: boolean;
}): Promise<{
  db: Awaited<ReturnType<typeof getRuntimeDb>>;
  bootstrap: PublicStorefrontBootstrap | null;
  viewerIsStoreMember: boolean;
}> {
  const db = await getRuntimeDb();
  let viewerUserId: string | null = null;
  try {
    const rawToken = await readSessionTokenFromCookies();
    if (rawToken) {
      const session = await new AuthService(db).resolveSession(rawToken);
      viewerUserId = session?.user.id ?? null;
    }
  } catch {
    viewerUserId = null;
  }

  const service = new StorefrontService(db);
  const bootstrap = await service.getPublicBootstrap({
    storeSlug: params.storeSlug,
    previewDraft: params.previewDraft,
    viewerUserId,
  });

  let viewerIsStoreMember = false;
  if (bootstrap && viewerUserId) {
    // Check if the authenticated viewer belongs to this store
    const checkDraft = await service.getPublicBootstrap({
      storeSlug: params.storeSlug,
      previewDraft: true,
      viewerUserId,
    });
    viewerIsStoreMember = Boolean(checkDraft?.isPreviewDraft);
  }

  return { db, bootstrap, viewerIsStoreMember };
}
