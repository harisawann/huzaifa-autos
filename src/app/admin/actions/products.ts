"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { done, fail, guardAction, type ActionState } from "@/lib/admin/auth";
import { dbMessage, fieldErrors, revalidateSite, slugSchema } from "@/lib/admin/helpers";

const money = (label: string) => z.coerce.number({ message: `${label} must be a number` }).min(0, `${label} cannot be negative`).max(100_000_000, `${label} is too large`);

const productSchema = z.object({
  id: z.string().uuid().optional().nullable(),
  name_en: z.string().trim().min(1, "Product name is required").max(200),
  name_ur: z.string().trim().max(200).optional().default(""),
  slug: slugSchema,
  sku: z.string().trim().min(1, "SKU is required").max(60),
  category_id: z.string().uuid().nullable().optional(),
  brand_id: z.string().uuid().nullable().optional(),
  description_en: z.string().trim().max(5000).optional().default(""),
  description_ur: z.string().trim().max(5000).optional().default(""),
  price_pkr: money("Regular price"),
  sale_price_pkr: z.union([z.literal(""), z.null(), money("Sale price")]).optional(),
  condition: z.enum(["new", "used", "refurbished"]),
  is_published: z.boolean(),
  is_featured: z.boolean(),
  quantity: z.coerce.number({ message: "Stock must be a number" }).int("Stock must be a whole number").min(0, "Stock cannot be negative").max(1_000_000),
  low_stock_threshold: z.coerce.number({ message: "Threshold must be a number" }).int().min(0).max(1_000_000),
  part_numbers: z.array(z.object({ part_number: z.string().trim().max(80), kind: z.enum(["oem", "aftermarket", "other"]) })).max(40),
  specifications: z.array(z.object({ key: z.string().trim().max(60), value: z.string().trim().max(200) })).max(40),
  compatibility: z.array(z.object({ vehicle_model_id: z.string().uuid(), verified: z.boolean() })).max(300),
}).refine((v) => v.sale_price_pkr === "" || v.sale_price_pkr == null || Number(v.sale_price_pkr) < v.price_pkr, { message: "Sale price must be lower than the regular price", path: ["sale_price_pkr"] });

export type SaveProductResult = { ok: true; id: string } | { ok: false; message: string; fieldErrors?: Record<string, string> };

export async function saveProduct(input: unknown): Promise<SaveProductResult> {
  const g = await guardAction("admin"); if (!g.ok) return { ok: false, message: g.error };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const specs: Record<string, string> = {};
  for (const s of v.specifications) if (s.key && s.value) specs[s.key] = s.value;
  const payload = { ...v, sale_price_pkr: v.sale_price_pkr === "" || v.sale_price_pkr == null ? "" : String(v.sale_price_pkr), specifications: specs };
  const { data, error } = await g.supabase.rpc("admin_save_product", { p: payload });
  if (error) {
    const m = dbMessage(error, "Product");
    return { ok: false, message: m.message, fieldErrors: m.field ? { [m.field]: "Already used" } : undefined };
  }
  revalidateSite(); revalidatePath("/admin/products");
  return { ok: true, id: String(data) };
}

export async function registerProductImages(productId: string, paths: string[]): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(productId);
  const list = z.array(z.string().max(200)).min(1).max(20).safeParse(paths);
  if (!id.success || !list.success) return fail("Invalid image upload.");
  const prefix = `products/${id.data}/`;
  if (!list.data.every((p) => p.startsWith(prefix) && !p.includes("..") && /^[A-Za-z0-9._\/-]+$/.test(p))) return fail("Invalid image path.");
  const { data: existing, error: e1 } = await g.supabase.from("product_images").select("sort_order,is_primary").eq("product_id", id.data);
  if (e1) return fail(dbMessage(e1, "Images").message);
  let next = Math.max(-1, ...(existing ?? []).map((r) => r.sort_order)) + 1;
  let needPrimary = !(existing ?? []).some((r) => r.is_primary);
  const rows = list.data.map((storage_path) => ({ product_id: id.data, storage_path, sort_order: next++, is_primary: needPrimary ? ((needPrimary = false), true) : false }));
  const { error } = await g.supabase.from("product_images").insert(rows);
  if (error) return fail(dbMessage(error, "Images").message);
  revalidateSite(); revalidatePath(`/admin/products/${id.data}`);
  return done(`${rows.length} image${rows.length > 1 ? "s" : ""} added.`);
}

export async function setPrimaryImage(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid image.");
  const { data: img } = await g.supabase.from("product_images").select("id,product_id").eq("id", id.data).maybeSingle();
  if (!img) return fail("Image not found.");
  const a = await g.supabase.from("product_images").update({ is_primary: false }).eq("product_id", img.product_id).eq("is_primary", true);
  if (a.error) return fail(dbMessage(a.error, "Image").message);
  const b = await g.supabase.from("product_images").update({ is_primary: true }).eq("id", img.id);
  if (b.error) return fail(dbMessage(b.error, "Image").message);
  revalidateSite(); revalidatePath(`/admin/products/${img.product_id}`);
  return done("Main image updated.");
}

export async function deleteProductImage(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid image.");
  const { data: img } = await g.supabase.from("product_images").select("id,product_id,storage_path,is_primary").eq("id", id.data).maybeSingle();
  if (!img) return fail("Image not found.");
  const { error } = await g.supabase.from("product_images").delete().eq("id", img.id);
  if (error) return fail(dbMessage(error, "Image").message);
  await g.supabase.storage.from("product-images").remove([img.storage_path]);
  if (img.is_primary) {
    const { data: nextImg } = await g.supabase.from("product_images").select("id").eq("product_id", img.product_id).order("sort_order").limit(1).maybeSingle();
    if (nextImg) await g.supabase.from("product_images").update({ is_primary: true }).eq("id", nextImg.id);
  }
  revalidateSite(); revalidatePath(`/admin/products/${img.product_id}`);
  return done("Image deleted.");
}

export async function deleteProduct(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid product.");
  const { data: imgs } = await g.supabase.from("product_images").select("storage_path").eq("product_id", id.data);
  const { error } = await g.supabase.from("products").delete().eq("id", id.data);
  if (error) return fail(dbMessage(error, "Product").message);
  if (imgs?.length) await g.supabase.storage.from("product-images").remove(imgs.map((i) => i.storage_path));
  revalidateSite(); revalidatePath("/admin/products");
  return done("Product deleted. Past orders keep their record of it.");
}

export async function togglePublish(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid product.");
  const publish = fd.get("publish") === "1";
  const { data, error } = await g.supabase.from("products").update({ is_published: publish }).eq("id", id.data).select("id");
  if (error) return fail(dbMessage(error, "Product").message);
  if (!data?.length) return fail("Product not found or you do not have permission.");
  revalidateSite(); revalidatePath("/admin/products");
  return done(publish ? "Product published. It is now visible on the website." : "Product unpublished. It is hidden from the website.");
}
