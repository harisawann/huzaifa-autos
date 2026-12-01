import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { ProductForm, emptyProduct, type ProductFormData } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Product" };

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("admin");
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !z.string().uuid().safeParse(id).success) notFound();
  const db = await createClient();

  const [cats, brands, models] = await Promise.all([
    db.from("categories").select("id,name").order("name"),
    db.from("brands").select("id,name").order("name"),
    db.from("vehicle_models").select("id,name,brand:brands(name)").order("name"),
  ]);
  const modelList = (models.data ?? []).map((m) => {
    const b = m.brand as unknown as { name: string } | { name: string }[] | null;
    return { id: m.id, name: m.name, brand_name: (Array.isArray(b) ? b[0]?.name : b?.name) ?? "" };
  }).sort((a, b) => (a.brand_name + a.name).localeCompare(b.brand_name + b.name));

  let initial: ProductFormData = emptyProduct;
  if (!isNew) {
    const { data: p } = await db.from("products")
      .select("*, inventory(quantity,low_stock_threshold), product_part_numbers(part_number,kind), product_compatibility(vehicle_model_id,verified), product_images(id,storage_path,is_primary,sort_order)")
      .eq("id", id).maybeSingle();
    if (!p) notFound();
    const inv = Array.isArray(p.inventory) ? p.inventory[0] : p.inventory;
    initial = {
      id: p.id, name_en: p.name_en, name_ur: p.name_ur ?? "", slug: p.slug, sku: p.sku,
      category_id: p.category_id ?? "", brand_id: p.brand_id ?? "",
      description_en: p.description_en ?? "", description_ur: p.description_ur ?? "",
      price_pkr: String(p.price_pkr), sale_price_pkr: p.sale_price_pkr == null ? "" : String(p.sale_price_pkr),
      condition: p.condition, is_published: p.is_published, is_featured: p.is_featured,
      quantity: String(inv?.quantity ?? 0), low_stock_threshold: String(inv?.low_stock_threshold ?? 0),
      part_numbers: (p.product_part_numbers ?? []).map((x: { part_number: string; kind: "oem" | "aftermarket" | "other" }) => ({ part_number: x.part_number, kind: x.kind })),
      specifications: Object.entries((p.specifications ?? {}) as Record<string, string>).map(([key, value]) => ({ key, value: String(value) })),
      compatibility: (p.product_compatibility ?? []).map((x: { vehicle_model_id: string; verified: boolean }) => ({ vehicle_model_id: x.vehicle_model_id, verified: x.verified })),
      images: [...(p.product_images ?? [])].sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
        .map((i: { id: string; storage_path: string; is_primary: boolean }) => ({ id: i.id, storage_path: i.storage_path, is_primary: i.is_primary })),
    };
  }
  return (
    <>
      <PageHeader title={isNew ? "Add product" : `Edit product: ${initial.name_en}`} />
      <ProductForm key={initial.id ?? "new"} initial={initial} categories={cats.data ?? []} brands={brands.data ?? []} models={modelList} />
    </>
  );
}
