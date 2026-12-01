import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyRow, PageHeader, fmtDate, tableCls, tdCls, thCls } from "@/components/admin/ui";

export const metadata = { title: "Stock history" };
const PER = 30;
const REASON: Record<string, string> = { order: "Order placed", order_cancel: "Order cancelled", order_reopen: "Order re-opened", manual_adjust: "Manual change", initial: "Initial stock" };

export default async function StockHistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("staff");
  const sp = await searchParams;
  const pv = sp.page; const page = Math.max(1, Math.min(1000, parseInt(Array.isArray(pv) ? pv[0] : pv ?? "", 10) || 1));
  const { data, count, error } = await (await createClient()).from("stock_movements")
    .select("id,product_id,product_sku,delta,quantity_after,reason,note,order_id,created_at,product:products(name_en)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  type M = { id: string; product_id: string | null; product_sku: string | null; delta: number; quantity_after: number; reason: string; note: string | null; order_id: string | null; created_at: string; product: { name_en: string } | null };
  const rows = (data ?? []) as unknown as M[];
  return (
    <>
      <PageHeader title="Stock history" subtitle="Every increase or decrease of stock, newest first." actions={<Link href="/admin/inventory" className="inline-flex h-10 items-center rounded-md border border-ink-3 bg-white px-4 text-sm font-semibold hover:border-ink">Back to inventory</Link>} />
      {error && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load history.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>When</th><th className={thCls}>Product</th><th className={thCls}>Change</th><th className={thCls}>Stock after</th><th className={thCls}>Reason</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 ? <EmptyRow colSpan={5}>No stock changes recorded yet.</EmptyRow> : rows.map((m) => (
              <tr key={m.id}>
                <td className={`${tdCls} whitespace-nowrap`}>{fmtDate(m.created_at)}</td>
                <td className={tdCls}>{m.product_id ? <Link href={`/admin/products/${m.product_id}`} className="font-semibold hover:underline">{m.product?.name_en ?? m.product_sku}</Link> : m.product_sku}<div className="text-xs text-ink-2" dir="ltr">{m.product_sku}</div></td>
                <td className={tdCls} dir="ltr"><span className={m.delta < 0 ? "font-semibold text-warn-fg" : "font-semibold text-ok-fg"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span></td>
                <td className={tdCls} dir="ltr">{m.quantity_after}</td>
                <td className={tdCls}>{REASON[m.reason] ?? m.reason}{m.note ? <div className="text-xs text-ink-2">{m.note}</div> : null}{m.order_id ? <Link href={`/admin/orders/${m.order_id}`} className="text-xs underline">View order</Link> : null}</td>
              </tr>))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (<nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
        {page > 1 ? <Link href={`/admin/inventory/history?page=${page - 1}`} className="font-semibold underline">Previous</Link> : <span />}<span className="text-ink-2">Page {page} of {pages}</span>
        {page < pages ? <Link href={`/admin/inventory/history?page=${page + 1}`} className="font-semibold underline">Next</Link> : <span />}</nav>)}
    </>
  );
}
