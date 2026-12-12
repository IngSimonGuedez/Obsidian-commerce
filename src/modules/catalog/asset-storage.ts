import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { UnsafeAssetUploadError } from "@/shared/domain/errors";

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DIGITAL_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

export type UploadAssetScope = "product-image" | "digital-deliverable";

export interface StoredAssetResult {
  readonly scope: UploadAssetScope;
  readonly storageKey: string;
  readonly publicUrl: string | null;
  readonly mimeType: string;
  readonly byteSize: number;
  readonly originalName: string;
}

/**
 * Port interface isolating asset persistence so local disk can be swapped
 * cleanly for Cloudflare R2 or AWS S3 without changing domain or API logic.
 */
export interface AssetStoragePort {
  saveAsset(params: {
    storeId: string;
    scope: UploadAssetScope;
    originalName: string;
    declaredMimeType: string;
    bytes: Buffer;
  }): Promise<StoredAssetResult>;
}

const IMAGE_SIGNATURES: ReadonlyArray<{
  ext: string;
  mime: string;
  match: (buf: Buffer) => boolean;
}> = [
  {
    ext: "png",
    mime: "image/png",
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  {
    ext: "jpg",
    mime: "image/jpeg",
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: "webp",
    mime: "image/webp",
    match: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
  {
    ext: "avif",
    mime: "image/avif",
    match: (b) =>
      b.length >= 12 &&
      b.subarray(4, 8).toString("ascii") === "ftyp" &&
      ["avif", "avis", "mif1"].includes(b.subarray(8, 12).toString("ascii")),
  },
];

const DIGITAL_SIGNATURES: ReadonlyArray<{
  ext: string;
  mime: string;
  match: (b: Buffer) => boolean;
}> = [
  {
    ext: "pdf",
    mime: "application/pdf",
    match: (b) => b.length >= 4 && b.subarray(0, 4).toString("ascii") === "%PDF",
  },
  {
    ext: "zip",
    mime: "application/zip",
    match: (b) =>
      b.length >= 4 &&
      b[0] === 0x50 &&
      b[1] === 0x4b &&
      (b[2] === 0x03 || b[2] === 0x05),
  },
  {
    ext: "mp3",
    mime: "audio/mpeg",
    match: (b) =>
      (b.length >= 3 && b.subarray(0, 3).toString("ascii") === "ID3") ||
      (b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0),
  },
  {
    ext: "mp4",
    mime: "video/mp4",
    match: (b) => b.length >= 8 && b.subarray(4, 8).toString("ascii") === "ftyp",
  },
];

/**
 * Verifies binary magic bytes so spoofed HTML/SVG/executables cannot bypass MIME checks.
 */
export function inspectAssetBinary(params: {
  scope: UploadAssetScope;
  originalName: string;
  declaredMimeType: string;
  bytes: Buffer;
}): { ext: string; mimeType: string } {
  if (params.bytes.length === 0) {
    throw new UnsafeAssetUploadError("El archivo enviado está vacío.");
  }

  const lowerName = params.originalName.toLowerCase();
  const lowerMime = params.declaredMimeType.toLowerCase();
  if (
    lowerName.endsWith(".svg") ||
    lowerName.endsWith(".html") ||
    lowerName.endsWith(".htm") ||
    lowerMime.includes("svg") ||
    lowerMime.includes("html")
  ) {
    throw new UnsafeAssetUploadError(
      "Los archivos SVG o HTML activos están bloqueados por seguridad XSS.",
    );
  }

  if (params.scope === "product-image") {
    if (params.bytes.length > MAX_IMAGE_UPLOAD_BYTES) {
      throw new UnsafeAssetUploadError(
        "Cada imagen de producto debe pesar máximo 5 MB.",
      );
    }

    const detected = IMAGE_SIGNATURES.find((sig) => sig.match(params.bytes));
    if (!detected) {
      throw new UnsafeAssetUploadError(
        "Formato de imagen no válido. Solo se permiten archivos reales PNG, JPEG, WebP o AVIF.",
      );
    }
    return { ext: detected.ext, mimeType: detected.mime };
  }

  if (params.bytes.length > MAX_DIGITAL_UPLOAD_BYTES) {
    throw new UnsafeAssetUploadError(
      "Los activos digitales locales permiten hasta 25 MB (usa URL segura para archivos mayores).",
    );
  }

  const detectedDigital = DIGITAL_SIGNATURES.find((sig) => sig.match(params.bytes));
  if (!detectedDigital) {
    throw new UnsafeAssetUploadError(
      "Formato digital no soportado. Usa PDF, ZIP, EPUB/ZIP, MP3 o MP4 válidos.",
    );
  }
  return { ext: detectedDigital.ext, mimeType: detectedDigital.mime };
}

/**
 * Local disk implementation of `AssetStoragePort`.
 * Public product images live under `public/uploads/stores/{storeId}/media/*`;
 * private digital deliverables stay outside `public/` under `.local-storage/digital/{storeId}/*`.
 */
export class LocalDiskAssetStorageAdapter implements AssetStoragePort {
  private readonly projectRoot: string;

  constructor(projectRoot = process.cwd()) {
    this.projectRoot = projectRoot;
  }

  public async saveAsset(params: {
    storeId: string;
    scope: UploadAssetScope;
    originalName: string;
    declaredMimeType: string;
    bytes: Buffer;
  }): Promise<StoredAssetResult> {
    const safeStoreId = params.storeId.replace(/[^a-zA-Z0-9_-]/g, "");
    const { ext, mimeType } = inspectAssetBinary(params);
    const assetUuid = crypto.randomUUID();
    const filename = `${assetUuid}.${ext}`;

    if (params.scope === "product-image") {
      const relDir = path.join("uploads", "stores", safeStoreId, "media");
      const absDir = path.join(this.projectRoot, "public", relDir);
      await fs.mkdir(absDir, { recursive: true });
      await fs.writeFile(path.join(absDir, filename), params.bytes);

      const storageKey = `stores/${safeStoreId}/media/${filename}`;
      return {
        scope: params.scope,
        storageKey,
        publicUrl: `/uploads/stores/${safeStoreId}/media/${filename}`,
        mimeType,
        byteSize: params.bytes.length,
        originalName: params.originalName,
      };
    }

    const absDir = path.join(
      this.projectRoot,
      ".local-storage",
      "digital",
      safeStoreId,
    );
    await fs.mkdir(absDir, { recursive: true });
    await fs.writeFile(path.join(absDir, filename), params.bytes);

    return {
      scope: params.scope,
      storageKey: `digital/${safeStoreId}/${filename}`,
      publicUrl: null,
      mimeType,
      byteSize: params.bytes.length,
      originalName: params.originalName,
    };
  }
}
