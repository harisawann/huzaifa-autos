import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/public";
import { locales } from "@/lib/i18n/config";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const entry = (path: string, priority: number): MetadataRoute.Sitemap =>
    locales.map((l) => ({
      url: `${site}/${l}${path}`, priority,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${site}/${x}${path}`])) },
    }));

  const out: MetadataRoute.Sitemap = ["", "/products", "/brands", "/categories", "/about", "/contact", "/privacy", "/terms"].flatMap((p) => entry(p, p === "" ? 1 : 0.7));
  try {
    const db = createPublicClient();
    const [products, brands, categories] = await Promise.all([
      db.from("products").select("slug,updated_at").eq("is_published", true).limit(5000),
      db.from("brands").select("slug").eq("is_active", true),
      db.from("categories").select("slug").eq("is_active", true),
    ]);
    for (const p of products.data ?? []) out.push(...entry(`/products/${p.slug}`, 0.8).map((e) => ({ ...e, lastModified: p.updated_at })));
    for (const b of brands.data ?? []) out.push(...entry(`/brands/${b.slug}`, 0.7));
    for (const c of categories.data ?? []) out.push(...entry(`/categories/${c.slug}`, 0.7));
  } catch (e) {
    console.error("[sitemap]", e instanceof Error ? e.message : e);
  }
  return out;
}
