import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveSuperadminPageContext } from "@/modules/superadmin/server-context";
import { SuperadminService } from "@/modules/superadmin/superadmin.service";
import { SuperadminStoreDetailView } from "@/modules/superadmin/ui/superadmin-store-detail-view";
import { DomainError } from "@/shared/domain/errors";

export const metadata: Metadata = {
  title: "Expediente de Comercio — OBSIDIAN Superadmin",
  description:
    "Supervisión financiera, suscripción, suspensión auditada y trazabilidad del comercio.",
};

export default async function AdminStoreDetailPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const ctx = await resolveSuperadminPageContext();
  if (!ctx.authorized) return null;

  try {
    const detail = await new SuperadminService(ctx.db).getStoreGovernanceDetail(
      ctx.user.id,
      storeId,
    );
    return <SuperadminStoreDetailView initialDetail={detail} />;
  } catch (err) {
    if (err instanceof DomainError && err.code === "STORE_NOT_FOUND") {
      notFound();
    }
    throw err;
  }
}
