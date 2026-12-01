import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader, PageHeader, StatusBadge, fmtDate } from "@/components/admin/ui";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Customer" };

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("staff");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = await createClient();
  const [{ data: c }, orders] = await Promise.all([
    db.from("admin_customer_summary").select("*").eq("id", id).maybeSingle(),
    db.from("orders").select("id,reference,status,total_pkr,created_at").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
  ]);
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.name} subtitle={`Customer since ${fmtDate(c.created_at)}`} actions={<Link href="/admin/customers" className="inline-flex h-10 items-center rounded-md border border-ink-3 bg-white px-4 text-sm font-semibold hover:border-ink">Back to customers</Link>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card><CardHeader title="Details" /><dl className="space-y-3 p-4 text-sm">
          <div><dt className="text-xs font-semibold uppercase text-ink-2">Phone</dt><dd dir="ltr" className="text-start"><a href={`tel:${c.phone}`} className="underline">{c.phone}</a></dd></div>
          <div><dt className="text-xs font-semibold uppercase text-ink-2">City</dt><dd>{c.city}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-ink-2">Address</dt><dd>{c.address}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-ink-2">Orders / total spent</dt><dd dir="ltr" className="text-start">{c.order_count} · {formatPKR(Number(c.total_spent_pkr))}</dd></div>
        </dl></Card>
        <Card className="lg:col-span-2"><CardHeader title="Order history" />
          <ul className="divide-y divide-line text-sm">
            {(orders.data ?? []).length === 0 && <li className="px-4 py-3 text-ink-2">No orders.</li>}
            {(orders.data ?? []).map((o) => (<li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-semibold hover:underline" dir="ltr">{o.reference}</Link><StatusBadge status={o.status} /><span dir="ltr">{formatPKR(Number(o.total_pkr))}</span><span className="text-xs text-ink-2">{fmtDate(o.created_at)}</span></li>))}
          </ul></Card>
      </div>
    </>
  );
}
