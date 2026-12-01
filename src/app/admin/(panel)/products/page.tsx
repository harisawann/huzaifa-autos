import Image from "next/image";
import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/supabase/public";
import { deleteProduct } from "@/app/admin/actions/products";
import { ConfirmAction } from "@/components/admin/ConfirmDialog";
import { PublishToggle } from "@/components/admin/PublishToggle";
import { Card, EmptyRow, LinkButton, PageHeader, StockBadge, inputCls, btnPrimary, tableCls, tdCls, thCls } from "@/components/admin/ui";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Products" };
const PER = 20;

type Row = {
  id: string; sku: string; name_en: string; price_pkr: number; sale_price_pkr: number | null; is_published: boolean; is_featured: boolean;
  category: { name: string } | null;
  inventory: { quantity: number; low_stock_threshold: number } | { quantity: number; low_stock_threshold: number }[] | null;
  product_images: { storage_path: string; is_primary: boolean }[];
};

export default async function ProductsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("admin");
  const sp = await searchParams;
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = one("q").replace(/[,()%*\\]/g, " ").trim().slice(0, 80);
  const status = ["published", "draft"].includes(one("status")) ? one("status") : "";
  const category = /^[0-9a-f-]{36}$/i.test(one("category")) ? one("category") : "";
  const page = Math.max(1, Math.min(1000, parseInt(one("page"), 10) || 1));

  const db = await createClient();
  let query = db.from("products")
    .select("id,sku,name_en,price_pkr,sale_price_pkr,is_published,is_featured,category:categories(name),inventory(quantity,low_stock_threshold),product_images(storage_path,is_primary)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (q) query = query.or(`name_en.ilike.%${q}%,sku.ilike.%${q}%,name_ur.ilike.%${q}%`);
  if (status) query = query.eq("is_published", status === "published");
  if (category) query = query.eq("category_id", category);
  const [{ data, count, error }, cats] = await Promise.all([query, db.from("categories").select("id,name").order("name")]);
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const href = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (status) u.set("status", status); if (category) u.set("category", category); if (p > 1) u.set("page", String(p)); const s = u.toString(); return `/admin/products${s ? `?${s}` : ""}`; };

  return (
    <>
      <PageHeader title="Products" subtitle={`${count ?? 0} product${count === 1 ? "" : "s"}`} actions={<LinkButton href="/admin/products/new" variant="accent">Add product</LinkButton>} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search name or SKU..." aria-label="Search products" className={`${inputCls} max-w-xs`} />
        <select name="status" defaultValue={status} aria-label="Status" className={`${inputCls} max-w-40`}><option value="">All statuses</option><option value="published">Published</option><option value="draft">Draft</option></select>
        <select name="category" defaultValue={category} aria-label="Category" className={`${inputCls} max-w-48`}><option value="">All categories</option>{(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button type="submit" className={btnPrimary}>Filter</button>
      </form>
      {error && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load products.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>Image</th><th className={thCls}>Product</th><th className={thCls}>Category</th><th className={thCls}>Price</th><th className={thCls}>Stock</th><th className={thCls}>Status</th><th className={thCls}><span className="sr-only">Actions</span></th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? <EmptyRow colSpan={7}>{q || status || category ? "No products match these filters." : "No products yet. Add your first product."}</EmptyRow> : rows.map((p) => {
              const inv = Array.isArray(p.inventory) ? p.inventory[0] : p.inventory;
              const img = p.product_images.find((i) => i.is_primary) ?? p.product_images[0];
              const url = img ? storageUrl(img.storage_path) : null;
              return (
                <tr key={p.id}>
                  <td className={tdCls}><div className="relative size-10 overflow-hidden rounded bg-page">{url && <Image src={url} alt="" fill sizes="40px" className="object-cover" />}</div></td>
                  <td className={tdCls}><Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name_en}</Link><div className="text-xs text-ink-2" dir="ltr">{p.sku}{p.is_featured ? " · Featured" : ""}</div></td>
                  <td className={tdCls}>{p.category?.name ?? "—"}</td>
                  <td className={tdCls} dir="ltr">{p.sale_price_pkr != null ? <><span className="font-semibold">{formatPKR(p.sale_price_pkr)}</span> <s className="text-xs text-ink-3">{formatPKR(p.price_pkr)}</s></> : formatPKR(p.price_pkr)}</td>
                  <td className={tdCls}>{inv ? <StockBadge quantity={inv.quantity} threshold={inv.low_stock_threshold} /> : "—"}</td>
                  <td className={tdCls}><PublishToggle id={p.id} published={p.is_published} /></td>
                  <td className={tdCls}><div className="flex justify-end gap-2"><Link href={`/admin/products/${p.id}`} className="inline-flex h-8 items-center rounded-md border border-ink-3 px-2 text-xs font-semibold hover:border-ink">Edit</Link>
                    <ConfirmAction compact action={deleteProduct} fields={{ id: p.id }} title={`Delete "${p.name_en}"?`} message="This removes the product and its images. Past orders keep their record." /></div></td>
                </tr>);
            })}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          {page > 1 ? <Link href={href(page - 1)} className="font-semibold underline">Previous</Link> : <span />}
          <span className="text-ink-2">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="font-semibold underline">Next</Link> : <span />}
        </nav>)}
    </>
  );
}
