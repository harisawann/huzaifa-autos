import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyRow, ORDER_STATUSES, PageHeader, STATUS_LABEL, StatusBadge, btnPrimary, fmtDate, inputCls, tableCls, tdCls, thCls } from "@/components/admin/ui";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Orders" };
const PER = 20;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("staff");
  const sp = await searchParams;
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = one("q").replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  const status = (ORDER_STATUSES as readonly string[]).includes(one("status")) ? one("status") : "";
  const from = DATE.test(one("from")) ? one("from") : ""; const to = DATE.test(one("to")) ? one("to") : "";
  const page = Math.max(1, Math.min(1000, parseInt(one("page"), 10) || 1));
  let qb = (await createClient()).from("orders").select("id,reference,customer_name,phone,city,status,total_pkr,created_at", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (q) qb = qb.or(`reference.ilike.%${q}%,customer_name.ilike.%${q}%,phone.ilike.%${q}%`);
  if (status) qb = qb.eq("status", status);
  if (from) qb = qb.gte("created_at", `${from}T00:00:00Z`);
  if (to) qb = qb.lt("created_at", new Date(new Date(`${to}T00:00:00Z`).getTime() + 86400000).toISOString());
  const { data, count, error } = await qb;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const href = (p: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (status) u.set("status", status); if (from) u.set("from", from); if (to) u.set("to", to); if (p > 1) u.set("page", String(p)); const s = u.toString(); return `/admin/orders${s ? `?${s}` : ""}`; };
  return (
    <>
      <PageHeader title="Orders" subtitle={`${count ?? 0} order${count === 1 ? "" : "s"}`} />
      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Order no., name or phone..." aria-label="Search orders" className={`${inputCls} max-w-xs`} />
        <select name="status" defaultValue={status} aria-label="Status" className={`${inputCls} max-w-44`}><option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        <label className="text-xs font-semibold text-ink-2">From<input type="date" name="from" defaultValue={from} className={`${inputCls} mt-1 w-40`} /></label>
        <label className="text-xs font-semibold text-ink-2">To<input type="date" name="to" defaultValue={to} className={`${inputCls} mt-1 w-40`} /></label>
        <button type="submit" className={btnPrimary}>Filter</button>
      </form>
      {error && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load orders.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>Order</th><th className={thCls}>Customer</th><th className={thCls}>City</th><th className={thCls}>Total</th><th className={thCls}>Status</th><th className={thCls}>Date</th></tr></thead>
          <tbody className="divide-y divide-line">
            {(data ?? []).length === 0 ? <EmptyRow colSpan={6}>{q || status || from || to ? "No orders match these filters." : "No orders yet."}</EmptyRow> : (data ?? []).map((o) => (
              <tr key={o.id}>
                <td className={tdCls}><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline" dir="ltr">{o.reference}</Link></td>
                <td className={tdCls}>{o.customer_name}<div className="text-xs text-ink-2" dir="ltr">{o.phone}</div></td>
                <td className={tdCls}>{o.city}</td>
                <td className={tdCls} dir="ltr">{formatPKR(Number(o.total_pkr))}</td>
                <td className={tdCls}><StatusBadge status={o.status} /></td>
                <td className={`${tdCls} whitespace-nowrap`}>{fmtDate(o.created_at)}</td>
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
