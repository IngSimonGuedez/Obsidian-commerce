import { NextResponse } from "next/server";
import { StorefrontService } from "@/modules/storefront/storefront.service";
import { getRuntimeDb } from "@/shared/db/runtime";

/**
 * `RF-03` / `#076`: Dynamic per-store `robots.txt` blocking crawling whenever
 * the store is not `ACTIVE` or has indexing disabled.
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
  const body = data.indexable
    ? `User-agent: *\nAllow: /\nSitemap: ${origin}/s/${storeSlug}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
