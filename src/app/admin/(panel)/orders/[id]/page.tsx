import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { OrderNoteForm, OrderStatusForm, PaymentInfoForm } from "@/components/admin/OpsForms";
import { Card, CardHeader, PageHeader, STATUS_LABEL, StatusBadge, fmtDate } from "@/components/admin/ui";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Order" };

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("staff");
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const db = await createClient();
  const [{ data: o }, items, history, notes] = await Promise.all([
    db.from("orders").select("*").eq("id", id).maybeSingle(),
    db.from("order_items").select("id,product_id,sku,product_name,unit_price_pkr,quantity,line_total_pkr").eq("order_id", id).order("product_name"),
    db.from("order_status_history").select("id,from_status,to_status,note,created_at").eq("order_id", id).order("created_at", { ascending: false }),
    db.from("order_notes").select("id,body,created_at").eq("order_id", id).order("created_at", { ascending: false }),
  ]);
  if (!o) notFound();
  return (
    <>
      <PageHeader title={`Order ${o.reference}`} subtitle={`Placed ${fmtDate(o.created_at)}`} actions={<Link href="/admin/orders" className="inline-flex h-10 items-center rounded-md border border-ink-3 bg-white px-4 text-sm font-semibold hover:border-ink">Back to orders</Link>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Items" />
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="bg-page text-xs uppercase tracking-wide text-ink-2"><th className="px-4 py-2 text-start">Product</th><th className="px-4 py-2 text-start">Price</th><th className="px-4 py-2 text-start">Qty</th><th className="px-4 py-2 text-start">Total</th></tr></thead>
              <tbody className="divide-y divide-line">
                {(items.data ?? []).map((i) => (<tr key={i.id}><td className="px-4 py-3">{i.product_id ? <Link href={`/admin/products/${i.product_id}`} className="font-semibold hover:underline">{i.product_name}</Link> : <span className="font-semibold">{i.product_name}</span>}<div className="text-xs text-ink-2" dir="ltr">{i.sku}</div></td>
                  <td className="px-4 py-3" dir="ltr">{formatPKR(Number(i.unit_price_pkr))}</td><td className="px-4 py-3" dir="ltr">{i.quantity}</td><td className="px-4 py-3 font-semibold" dir="ltr">{formatPKR(Number(i.line_total_pkr))}</td></tr>))}
              </tbody>
              <tfoot><tr className="border-t border-line"><td colSpan={3} className="px-4 py-3 text-end font-semibold">Total</td><td className="px-4 py-3 font-bold" dir="ltr">{formatPKR(Number(o.total_pkr))}</td></tr></tfoot>
            </table></div>
          </Card>
          <Card>
            <CardHeader title="Customer and delivery" />
            <dl className="grid gap-4 p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs font-semibold uppercase text-ink-2">Name</dt><dd>{o.customer_id ? <Link href={`/admin/customers/${o.customer_id}`} className="font-semibold hover:underline">{o.customer_name}</Link> : o.customer_name}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-2">Phone</dt><dd dir="ltr" className="text-start"><a href={`tel:${o.phone}`} className="underline">{o.phone}</a></dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-2">City</dt><dd>{o.city}</dd></div>
              <div><dt className="text-xs font-semibold uppercase text-ink-2">Delivery address</dt><dd>{o.delivery_address}</dd></div>
              {o.notes && <div className="sm:col-span-2"><dt className="text-xs font-semibold uppercase text-ink-2">Customer note</dt><dd>{o.notes}</dd></div>}
            </dl>
          </Card>
          <Card>
            <CardHeader title="Status history" />
            <ul className="divide-y divide-line text-sm">
              {(history.data ?? []).map((h) => (<li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><span>{h.from_status ? `${STATUS_LABEL[h.from_status] ?? h.from_status} → ` : ""}<strong>{STATUS_LABEL[h.to_status] ?? h.to_status}</strong>{h.note ? <span className="text-ink-2"> — {h.note}</span> : null}</span><span className="text-xs text-ink-2">{fmtDate(h.created_at)}</span></li>))}
              {(history.data ?? []).length === 0 && <li className="px-4 py-3 text-ink-2">No history yet.</li>}
            </ul>
          </Card>
        </div>
        <div className="space-y-6">
          <Card><CardHeader title="Status" /><div className="space-y-4 p-4"><StatusBadge status={o.status} /><OrderStatusForm key={o.status} id={o.id} status={o.status} /></div></Card>
          <Card><CardHeader title="Payment" /><div className="p-4"><PaymentInfoForm id={o.id} value={o.payment_info ?? ""} /></div></Card>
          <Card><CardHeader title="Internal notes" /><div className="space-y-4 p-4"><OrderNoteForm id={o.id} />
            <ul className="space-y-3 text-sm">{(notes.data ?? []).map((n) => (<li key={n.id} className="rounded bg-page p-3"><p className="whitespace-pre-wrap">{n.body}</p><p className="mt-1 text-xs text-ink-2">{fmtDate(n.created_at)}</p></li>))}</ul></div></Card>
        </div>
      </div>
    </>
  );
}
