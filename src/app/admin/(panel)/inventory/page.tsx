import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { StockAdjustForm } from "@/components/admin/OpsForms";
import { Card, EmptyRow, PageHeader, StockBadge, btnPrimary, inputCls, tableCls, tdCls, thCls } from "@/components/admin/ui";

export const metadata = { title: "Inventory" };
const PER = 25;

type Row = { product_id: string; quantity: number; low_stock_threshold: number; product: { name_en: string; sku: string } | null };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireAdminPage("staff");
  const sp = await searchParams;
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = one("q").replace(/[,()%*\\]/g, " ").trim().slice(0, 80);
  const filter = ["low", "out"].includes(one("filter")) ? one("filter") : "";
  const page = Math.max(1, Math.min(1000, parseInt(one("page"), 10) || 1));
  const db = await createClient();

  let ids: string[] | null = null;
  if (q) {
    const { data } = await db.from("products").select("id").or(`name_en.ilike.%${q}%,sku.ilike.%${q}%`).limit(500);
    ids = (data ?? []).map((p) => p.id);
  }
  let rows: Row[] = []; let total = 0; let failed = false;
  if (ids === null || ids.length) {
    // low/out are compared against each row's own threshold, so fetch and filter here (catalogue is small).
    let qb = db.from("inventory").select("product_id,quantity,low_stock_threshold,product:products(name_en,sku)").order("quantity", { ascending: true }).limit(5000);
    if (ids) qb = qb.in("product_id", ids);
    if (filter === "out") qb = qb.eq("quantity", 0);
    const { data, error } = await qb;
    failed = Boolean(error);
    let list = (data ?? []) as unknown as Row[];
    if (filter === "low") list = list.filter((r) => r.quantity > 0 && r.quantity <= r.low_stock_threshold);
    total = list.length;
    rows = list.slice((page - 1) * PER, page * PER);
  }
  const pages = Math.max(1, Math.ceil(total / PER));
  const href = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (filter) u.set("filter", filter); if (p > 1) u.set("page", String(p)); const s = u.toString(); return `/admin/inventory${s ? `?${s}` : ""}`; };
  return (
    <>
      <PageHeader title="Inventory" subtitle="Set the real stock count. Every change is recorded in the history." actions={<Link href="/admin/inventory/history" className="inline-flex h-10 items-center rounded-md border border-ink-3 bg-white px-4 text-sm font-semibold hover:border-ink">Stock history</Link>} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search name or SKU..." aria-label="Search inventory" className={`${inputCls} max-w-xs`} />
        <select name="filter" defaultValue={filter} aria-label="Stock filter" className={`${inputCls} max-w-44`}><option value="">All stock levels</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
        <button type="submit" className={btnPrimary}>Filter</button>
      </form>
      {failed && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load inventory.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>Product</th><th className={thCls}>Status</th><th className={thCls}>Update stock</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? <EmptyRow colSpan={3}>{q || filter ? "Nothing matches these filters." : "No inventory yet. Add a product first."}</EmptyRow> : rows.map((r) => (
              <tr key={r.product_id}>
                <td className={tdCls}><Link href={`/admin/products/${r.product_id}`} className="font-semibold hover:underline">{r.product?.name_en ?? "Unknown"}</Link><div className="text-xs text-ink-2" dir="ltr">{r.product?.sku}</div></td>
                <td className={tdCls}><StockBadge quantity={r.quantity} threshold={r.low_stock_threshold} /></td>
                <td className={tdCls}><StockAdjustForm key={`${r.product_id}-${r.quantity}`} id={r.product_id} quantity={r.quantity} threshold={r.low_stock_threshold} canEditThreshold={ctx.role !== "staff"} /></td>
              </tr>))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (<nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        {page > 1 ? <Link href={href(page - 1)} className="font-semibold underline">Previous</Link> : <span />}<span className="text-ink-2">Page {page} of {pages}</span>
        {page < pages ? <Link href={href(page + 1)} className="font-semibold underline">Next</Link> : <span />}</nav>)}
    </>
  );
}
