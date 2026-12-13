import { NextResponse } from "next/server";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { getRuntimeDb } from "@/shared/db/runtime";

/**
 * `RF-03` / `#076`: Dynamic per-store `sitemap.xml` exposing only ACTIVE products,
 * categories, and published pages for this tenant.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ storeSlug: string }> },
) {
  const { storeSlug } = await params;
  const db = await getRuntimeDb();
  const data = await new StorefrontService(db).buildSitemapData(storeSlug);

  if (!data) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const origin = new URL(request.url).origin;
  const entries = data.indexable ? data.urls : [];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url><loc>${origin}${entry.path}</loc><lastmod>${entry.lastModified}</lastmod></url>`,
  )
  .join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
