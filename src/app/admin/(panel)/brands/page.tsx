import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteBrand, deleteModel } from "@/app/admin/actions/brands";
import { ConfirmAction } from "@/components/admin/ConfirmDialog";
import { BrandForm, ModelForm } from "@/components/admin/forms";
import { Card, CardHeader, EmptyRow, PageHeader, tableCls, tdCls, thCls } from "@/components/admin/ui";

export const metadata = { title: "Brands & Vehicle Models" };
const small = "inline-flex h-8 items-center rounded-md border border-ink-3 px-2 text-xs font-semibold hover:border-ink";

export default async function BrandsAdminPage({ searchParams }: { searchParams: Promise<{ brand?: string; model?: string }> }) {
  await requireAdminPage("admin");
  const sp = await searchParams;
  const db = await createClient();
  const [brands, models, compat] = await Promise.all([
    db.from("brands").select("id,slug,name,name_ur,sort_order,is_active").order("sort_order").order("name"),
    db.from("vehicle_models").select("id,brand_id,slug,name,name_ur,year_from,year_to,is_active").order("name"),
    db.from("product_compatibility").select("vehicle_model_id").limit(20000),
  ]);
  const modelCount = new Map<string, number>(); const compatCount = new Map<string, number>();
  for (const m of models.data ?? []) modelCount.set(m.brand_id, (modelCount.get(m.brand_id) ?? 0) + 1);
  for (const c of compat.data ?? []) compatCount.set(c.vehicle_model_id, (compatCount.get(c.vehicle_model_id) ?? 0) + 1);
  const brandName = new Map((brands.data ?? []).map((b) => [b.id, b.name]));
  const editBrand = (brands.data ?? []).find((b) => b.id === sp.brand);
  const editModel = (models.data ?? []).find((m) => m.id === sp.model);

  return (
    <>
      <PageHeader title="Brands & Vehicle Models" subtitle="Add the real vehicle models you sell parts for. Compatibility is set on each product's edit page." />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card className="overflow-x-auto">
          <CardHeader title="Brands" />
          <table className={tableCls}>
            <thead><tr><th className={thCls}>Brand</th><th className={thCls}>Urdu</th><th className={thCls}>Models</th><th className={thCls}>Status</th><th className={thCls}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {(brands.data ?? []).length === 0 ? <EmptyRow colSpan={5}>No brands yet.</EmptyRow> : (brands.data ?? []).map((b) => (
                <tr key={b.id}><td className={`${tdCls} font-semibold`}>{b.name}<span className="block text-xs font-normal text-ink-2" dir="ltr">{b.slug}</span></td><td className={`${tdCls} font-urdu`} dir="rtl">{b.name_ur ?? "—"}</td>
                  <td className={tdCls} dir="ltr">{modelCount.get(b.id) ?? 0}</td><td className={tdCls}>{b.is_active ? "Active" : "Hidden"}</td>
                  <td className={tdCls}><div className="flex justify-end gap-2"><Link href={`/admin/brands?brand=${b.id}`} className={small}>Edit</Link><ConfirmAction compact action={deleteBrand} fields={{ id: b.id }} title={`Delete brand "${b.name}"?`} message="A brand that still has models or products cannot be deleted." /></div></td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="h-fit p-5"><h2 className="mb-3 font-bold">{editBrand ? `Edit brand: ${editBrand.name}` : "Add brand"}</h2><BrandForm brand={editBrand} /></Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card className="overflow-x-auto">
          <CardHeader title="Vehicle models" />
          <table className={tableCls}>
            <thead><tr><th className={thCls}>Model</th><th className={thCls}>Brand</th><th className={thCls}>Years</th><th className={thCls}>Compatible products</th><th className={thCls}>Status</th><th className={thCls}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {(models.data ?? []).length === 0 ? <EmptyRow colSpan={6}>No vehicle models yet. Add the models you sell parts for.</EmptyRow> : (models.data ?? []).map((m) => (
                <tr key={m.id}><td className={`${tdCls} font-semibold`}>{m.name}{m.name_ur && <span className="block text-xs font-normal font-urdu" dir="rtl">{m.name_ur}</span>}</td><td className={tdCls}>{brandName.get(m.brand_id)}</td>
                  <td className={tdCls} dir="ltr">{m.year_from || m.year_to ? `${m.year_from ?? ""}–${m.year_to ?? ""}` : "—"}</td><td className={tdCls} dir="ltr">{compatCount.get(m.id) ?? 0}</td><td className={tdCls}>{m.is_active ? "Active" : "Hidden"}</td>
                  <td className={tdCls}><div className="flex justify-end gap-2"><Link href={`/admin/brands?model=${m.id}`} className={small}>Edit</Link><ConfirmAction compact action={deleteModel} fields={{ id: m.id }} title={`Delete model "${m.name}"?`} message="Products will no longer be listed as compatible with this model." /></div></td></tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card className="h-fit p-5"><h2 className="mb-3 font-bold">{editModel ? `Edit model: ${editModel.name}` : "Add vehicle model"}</h2>
          <ModelForm brands={(brands.data ?? []).map((b) => ({ id: b.id, name: b.name }))} model={editModel} /></Card>
      </div>
    </>
  );
}
