import Image from "next/image";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/supabase/public";
import { deleteCategory } from "@/app/admin/actions/categories";
import { ConfirmAction } from "@/components/admin/ConfirmDialog";
import { Card, EmptyRow, LinkButton, PageHeader, tableCls, tdCls, thCls } from "@/components/admin/ui";

export const metadata = { title: "Categories" };

export default async function CategoriesAdminPage() {
  await requireAdminPage("admin");
  const db = await createClient();
  const [cats, counts] = await Promise.all([
    db.from("categories").select("id,slug,name,name_ur,sort_order,is_active,image_path").order("sort_order").order("name"),
    db.from("products").select("category_id").limit(10000),
  ]);
  const perCat = new Map<string, number>();
  for (const p of counts.data ?? []) if (p.category_id) perCat.set(p.category_id, (perCat.get(p.category_id) ?? 0) + 1);
  return (
    <>
      <PageHeader title="Categories" subtitle="Groups that customers use to browse parts. Create only the categories you really stock." actions={<LinkButton href="/admin/categories/new" variant="accent">Add category</LinkButton>} />
      {cats.error && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load categories.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>Image</th><th className={thCls}>Name</th><th className={thCls}>Urdu name</th><th className={thCls}>Slug</th><th className={thCls}>Order</th><th className={thCls}>Products</th><th className={thCls}>Status</th><th className={thCls}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {(cats.data ?? []).length === 0 ? <EmptyRow colSpan={8}>No categories yet. Add your first category.</EmptyRow> : (cats.data ?? []).map((c) => {
              const img = storageUrl(c.image_path);
              return (
                <tr key={c.id}>
                  <td className={tdCls}><div className="relative size-10 overflow-hidden rounded bg-page">{img && <Image src={img} alt="" fill sizes="40px" className="object-cover" />}</div></td>
                  <td className={`${tdCls} font-semibold`}>{c.name}</td>
                  <td className={`${tdCls} font-urdu`} dir="rtl">{c.name_ur ?? "—"}</td>
                  <td className={`${tdCls} text-ink-2`} dir="ltr">{c.slug}</td>
                  <td className={tdCls} dir="ltr">{c.sort_order}</td>
                  <td className={tdCls} dir="ltr">{perCat.get(c.id) ?? 0}</td>
                  <td className={tdCls}><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.is_active ? "bg-ok-bg text-ok-fg" : "bg-page text-ink-2 border border-line"}`}>{c.is_active ? "Active" : "Hidden"}</span></td>
                  <td className={tdCls}><div className="flex justify-end gap-2"><Link href={`/admin/categories/${c.id}`} className="inline-flex h-8 items-center rounded-md border border-ink-3 px-2 text-xs font-semibold hover:border-ink">Edit</Link>
                    <ConfirmAction compact action={deleteCategory} fields={{ id: c.id }} title={`Delete "${c.name}"?`} message="This cannot be undone. A category that still has products cannot be deleted." /></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
