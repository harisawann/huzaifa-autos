import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, EmptyRow, PageHeader, btnPrimary, fmtDate, inputCls, tableCls, tdCls, thCls } from "@/components/admin/ui";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Customers" };
const PER = 25;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("staff");
  const sp = await searchParams;
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const q = one("q").replace(/[,()%*\\]/g, " ").trim().slice(0, 60);
  const page = Math.max(1, Math.min(1000, parseInt(one("page"), 10) || 1));
  let qb = (await createClient()).from("admin_customer_summary").select("id,name,phone,city,order_count,total_spent_pkr,last_order_at,created_at", { count: "exact" })
    .order("last_order_at", { ascending: false, nullsFirst: false }).range((page - 1) * PER, page * PER - 1);
  if (q) qb = qb.or(`name.ilike.%${q}%,phone.ilike.%${q}%,city.ilike.%${q}%`);
  const { data, count, error } = await qb;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER));
  const href = (p: number) => `/admin/customers?${new URLSearchParams({ ...(q ? { q } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`;
  return (
    <>
      <PageHeader title="Customers" subtitle="People who have placed an order. They are created automatically at checkout." />
      <form className="mb-4 flex gap-2" role="search"><input name="q" defaultValue={q} placeholder="Search name, phone or city..." aria-label="Search customers" className={`${inputCls} max-w-xs`} /><button type="submit" className={btnPrimary}>Search</button></form>
      {error && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Could not load customers.</p>}
      <Card className="overflow-x-auto">
        <table className={tableCls}>
          <thead><tr><th className={thCls}>Customer</th><th className={thCls}>City</th><th className={thCls}>Orders</th><th className={thCls}>Total spent</th><th className={thCls}>Last order</th></tr></thead>
          <tbody className="divide-y divide-line">
            {(data ?? []).length === 0 ? <EmptyRow colSpan={5}>{q ? "No customers match your search." : "No customers yet."}</EmptyRow> : (data ?? []).map((c) => (
              <tr key={c.id}>
                <td className={tdCls}><Link href={`/admin/customers/${c.id}`} className="font-semibold hover:underline">{c.name}</Link><div className="text-xs text-ink-2" dir="ltr">{c.phone}</div></td>
                <td className={tdCls}>{c.city}</td><td className={tdCls} dir="ltr">{c.order_count}</td>
                <td className={tdCls} dir="ltr">{formatPKR(Number(c.total_spent_pkr))}</td><td className={`${tdCls} whitespace-nowrap`}>{fmtDate(c.last_order_at)}</td>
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
