import { NextResponse } from "next/server";
import {
  LocalDiskAssetStorageAdapter,
  type UploadAssetScope,
} from "@/modules/catalog/asset-storage";
import { requireApiSession } from "@/modules/identity/request-context";
import { toApiErrorResponse } from "@/modules/identity/session-cookie";
import {
  assertStoreAdminRole,
  requireAuthorizedStoreMembership,
} from "@/modules/tenants/onboarding.service";
import { DomainError } from "@/shared/domain/errors";

type RouteParams = { params: Promise<{ storeSlug: string }> };

const storageAdapter = new LocalDiskAssetStorageAdapter();

/**
 * `#032`/`#033` — Verified multipart file upload for product gallery images (<= 5 MB)
 * and private digital deliverables (<= 25 MB) isolated per `store_id`.
 */
export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { db, session } = await requireApiSession();
    const { storeSlug } = await params;
    const { store, role } = await requireAuthorizedStoreMembership(db, {
      actorUserId: session.user.id,
      storeSlug,
    });
    assertStoreAdminRole(role);

    const formData = await request.formData();
    const rawFile = formData.get("file");
    const rawScope = String(formData.get("scope") ?? "product-image");

    if (
      rawScope !== "product-image" &&
      rawScope !== "digital-deliverable"
    ) {
      throw new DomainError(
        "INVALID_UPLOAD_SCOPE",
        "El tipo de carga debe ser product-image o digital-deliverable.",
        400,
      );
    }

    if (!(rawFile instanceof File)) {
      throw new DomainError(
        "MISSING_UPLOAD_FILE",
        "Debes adjuntar un archivo válido en el campo 'file'.",
        400,
      );
    }

    const bytes = Buffer.from(await rawFile.arrayBuffer());
    const stored = await storageAdapter.saveAsset({
      storeId: store.id,
      scope: rawScope as UploadAssetScope,
      originalName: rawFile.name,
      declaredMimeType: rawFile.type || "application/octet-stream",
      bytes,
    });

    return NextResponse.json({ asset: stored }, { status: 201 });
  } catch (error) {
    return toApiErrorResponse(error);
  }
}
