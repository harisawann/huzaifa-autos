import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Brand, BusinessSettings, Category, ProductCardData } from "@/types/catalog";

/** Every loader returns { data, error }. A failure never crashes the page: it shows an error state. */
export type Result<T> = { data: T; error: boolean };

async function safe<T>(fallback: T, run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { data: await run(), error: false };
  } catch (e) {
    console.error("[catalog]", e instanceof Error ? e.message : e);
    return { data: fallback, error: true };
  }
}

/**
 * Server-side data cache for public catalog reads. A cached read is shared by every page and every visitor,
 * so a page render does not wait for the database. Failures are thrown (never cached) and handled by safe().
 * Admin saves call revalidateTag("catalog") (see revalidateSite), so changes still show up straight away.
 */
export const CATALOG_TAG = "catalog";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cached<A extends any[], T>(name: string, fn: (...a: A) => Promise<T>, revalidate = 300) {
  return unstable_cache(fn, ["catalog", name], { revalidate, tags: [CATALOG_TAG] });
}

export function getBrands() {
  return safe<Brand[]>([], cached("brands", async () => {
    const { data, error } = await createPublicClient()
      .from("brands").select("id,slug,name,name_ur,logo_path")
      .eq("is_active", true).order("sort_order");
    if (error) throw error;
    return data ?? [];
  }));
}

export function getCategories() {
  return safe<Category[]>([], cached("categories", async () => {
    const { data, error } = await createPublicClient()
      .from("categories").select("id,slug,name,name_ur,description,image_path")
      .eq("is_active", true).order("sort_order");
    if (error) throw error;
    return data ?? [];
  }));
}

export function getBusinessSettings() {
  return safe<BusinessSettings | null>(null, cached("settings", async () => {
    const { data, error } = await createPublicClient()
      .from("business_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  }));
}

type Row = {
  id: string; slug: string; sku: string; name_en: string; name_ur: string | null;
  price_pkr: number | string; sale_price_pkr?: number | string | null; condition: ProductCardData["condition"];
  brand: { name: string; name_ur: string | null } | { name: string; name_ur: string | null }[] | null;
  images: { storage_path: string; alt_text: string | null; is_primary: boolean; sort_order: number }[] | null;
  inventory: { quantity: number } | { quantity: number }[] | null;
};

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

/** price_pkr is always what the customer pays; regular_price_pkr is set only while a sale price is active. */
export function priceFields(r: { price_pkr: number | string; sale_price_pkr?: number | string | null }) {
  const regular = Number(r.price_pkr);
  const sale = r.sale_price_pkr == null ? null : Number(r.sale_price_pkr);
  return sale != null && sale < regular ? { price_pkr: sale, regular_price_pkr: regular } : { price_pkr: regular, regular_price_pkr: null };
}

export function toCard(r: Row): ProductCardData {
  const imgs = [...(r.images ?? [])].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
  const brand = one(r.brand);
  return {
    id: r.id, slug: r.slug, sku: r.sku, name_en: r.name_en, name_ur: r.name_ur,
    ...priceFields(r), condition: r.condition,
    brand_name: brand?.name ?? null, brand_name_ur: brand?.name_ur ?? null,
    image_path: imgs[0]?.storage_path ?? null, image_alt: imgs[0]?.alt_text ?? null,
    quantity: one(r.inventory)?.quantity ?? 0,
  };
}

export const PRODUCT_CARD_SELECT =
  "id,slug,sku,name_en,name_ur,price_pkr,sale_price_pkr,condition,brand:brands(name,name_ur),images:product_images(storage_path,alt_text,is_primary,sort_order),inventory(quantity)";

export function getFeaturedProducts(limit = 8) {
  return safe<ProductCardData[]>([], () => cached("featured", async (limit: number) => {
    const { data, error } = await createPublicClient()
      .from("products").select(PRODUCT_CARD_SELECT)
      .eq("is_published", true).eq("is_featured", true)
      .order("created_at", { ascending: false }).limit(limit);
    if (error) throw error;
    return ((data ?? []) as unknown as Row[]).map(toCard);
  }, 60)(limit));
}

// ---------- listing, search and detail ----------
import type { ListingParams } from "@/lib/validation/listing";
import type { ProductDetail, VehicleModel } from "@/types/catalog";

export const PAGE_SIZE = 12;

export function searchProducts(p: ListingParams) {
  return safe<{ items: ProductCardData[]; total: number }>({ items: [], total: 0 }, () => cached("search", async (p: ListingParams) => {
    const db = createPublicClient();
    const { data: hits, error } = await db.rpc("search_products", {
      p_q: p.q ?? null, p_brand: p.brand ?? null, p_model: p.model ?? null, p_category: p.category ?? null,
      p_min_price: p.min ?? null, p_max_price: p.max ?? null, p_in_stock: p.stock ?? false,
      p_sort: p.sort, p_limit: PAGE_SIZE, p_offset: (p.page - 1) * PAGE_SIZE,
    });
    if (error) throw error;
    const rows = (hits ?? []) as { product_id: string; total_count: number | string }[];
    if (rows.length === 0) return { items: [], total: 0 };
    const { data, error: e2 } = await db.from("products").select(PRODUCT_CARD_SELECT).in("id", rows.map((r) => r.product_id));
    if (e2) throw e2;
    const byId = new Map(((data ?? []) as unknown as Row[]).map((r) => [r.id, toCard(r)]));
    return { items: rows.map((r) => byId.get(r.product_id)).filter((x): x is ProductCardData => Boolean(x)), total: Number(rows[0].total_count) };
  }, 60)(p));
}

export function getVehicleModels() {
  return safe<VehicleModel[]>([], cached("models", async () => {
    const { data, error } = await createPublicClient()
      .from("vehicle_models").select("id,slug,name,name_ur,brand:brands(slug,name)").eq("is_active", true).order("name");
    if (error) throw error;
    return ((data ?? []) as unknown as { id: string; slug: string; name: string; name_ur: string | null; brand: { slug: string; name: string } | { slug: string; name: string }[] }[])
      .map((m) => { const b = one(m.brand); return { id: m.id, slug: m.slug, name: m.name, name_ur: m.name_ur, brand_slug: b?.slug ?? "", brand_name: b?.name ?? "" }; });
  }));
}

export function getBrandBySlug(slug: string) {
  return safe<Brand | null>(null, () => cached("brandBySlug", async (slug: string) => {
    const { data, error } = await createPublicClient().from("brands").select("id,slug,name,name_ur,logo_path").eq("slug", slug).eq("is_active", true).maybeSingle();
    if (error) throw error;
    return data;
  })(slug));
}

export function getCategoryBySlug(slug: string) {
  return safe<Category | null>(null, () => cached("categoryBySlug", async (slug: string) => {
    const { data, error } = await createPublicClient().from("categories").select("id,slug,name,name_ur,description,image_path").eq("slug", slug).eq("is_active", true).maybeSingle();
    if (error) throw error;
    return data;
  })(slug));
}

const DETAIL_SELECT =
  "id,slug,sku,name_en,name_ur,description_en,description_ur,specifications,price_pkr,sale_price_pkr,condition," +
  "brand:brands(name,name_ur,slug),category:categories(name,name_ur,slug)," +
  "images:product_images(storage_path,alt_text,is_primary,sort_order),part_numbers:product_part_numbers(part_number,kind)," +
  "compat:product_compatibility(verified,notes,model:vehicle_models(name,name_ur,year_from,year_to,brand:brands(name,name_ur)))," +
  "inventory(quantity)";

export function getProductBySlug(slug: string) {
  return safe<ProductDetail | null>(null, () => cached("productBySlug", async (slug: string) => {
    const { data, error } = await createPublicClient().from("products").select(DETAIL_SELECT).eq("slug", slug).eq("is_published", true).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = data as any;
    const imgs = [...(r.images ?? [])].sort((a: { is_primary: boolean; sort_order: number }, b: { is_primary: boolean; sort_order: number }) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order);
    return {
      id: r.id, slug: r.slug, sku: r.sku, name_en: r.name_en, name_ur: r.name_ur,
      description_en: r.description_en, description_ur: r.description_ur,
      specifications: r.specifications && typeof r.specifications === "object" ? r.specifications : {},
      ...priceFields(r), condition: r.condition,
      brand: one(r.brand), category: one(r.category),
      images: imgs.map((i: { storage_path: string; alt_text: string | null }) => ({ storage_path: i.storage_path, alt_text: i.alt_text })),
      part_numbers: r.part_numbers ?? [],
      compatibility: (r.compat ?? []).filter((c: { verified: boolean }) => c.verified).map((c: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
        const m = one(c.model) as any; const b = one(m?.brand) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
        return { model_name: m?.name ?? "", model_name_ur: m?.name_ur ?? null, brand_name: b?.name ?? "", brand_name_ur: b?.name_ur ?? null, year_from: m?.year_from ?? null, year_to: m?.year_to ?? null, notes: c.notes };
      }),
      quantity: one(r.inventory as { quantity: number } | { quantity: number }[] | null)?.quantity ?? 0,
    };
  }, 60)(slug));
}
