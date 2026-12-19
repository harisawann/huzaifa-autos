import Link from "next/link";
import { AlertTriangle, Boxes, CheckCircle2, Clock, Package, PackageX, ShoppingBag, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { formatPKR } from "@/lib/utils";
import { Card, CardHeader, LinkButton, PageHeader, StatusBadge, ORDER_STATUSES, STATUS_LABEL, fmtDate, tableCls, tdCls, thCls, EmptyRow } from "@/components/admin/ui";
import { SalesChart } from "@/components/admin/SalesChart";

export const metadata = { title: "Dashboard" };

type Inv = { quantity: number; low_stock_threshold: number; product: { id: string; sku: string; name_en: string } | { id: string; sku: string; name_en: string }[] | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const ctx = await requireAdminPage("staff");
  const { denied } = await searchParams;
  const db = await createClient();
  const since = new Date(Date.now() - 29 * 86400_000);
  since.setHours(0, 0, 0, 0);

  const count = (table: string, filter?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const q = db.from(table).select("id", { count: "exact", head: true });
    return filter ? filter(q) : q;
  };
  const [products, orders, customers, inv, recent, sales, history, moves, ...byStatus] = await Promise.all([
    count("products"), count("orders"), count("customers"),
    db.from("inventory").select("quantity,low_stock_threshold,product:products(id,sku,name_en)").limit(5000),
    db.from("orders").select("id,reference,customer_name,total_pkr,status,created_at").order("created_at", { ascending: false }).limit(8),
    db.from("orders").select("total_pkr,status,created_at").gte("created_at", since.toISOString()).limit(5000),
    db.from("order_status_history").select("id,to_status,created_at,order:orders(reference)").order("created_at", { ascending: false }).limit(8),
    db.from("stock_movements").select("id,product_sku,delta,reason,created_at").order("created_at", { ascending: false }).limit(8),
    ...ORDER_STATUSES.map((s) => count("orders", (q) => q.eq("status", s))),
  ]);

  const loadError = [products, orders, customers, inv, recent, sales, history, moves].some((r) => r.error);
  const inventory = (inv.data ?? []) as unknown as Inv[];
  const totalUnits = inventory.reduce((s, i) => s + i.quantity, 0);
  const outOfStock = inventory.filter((i) => i.quantity <= 0);
  const lowStock = inventory.filter((i) => i.quantity > 0 && i.quantity <= i.low_stock_threshold);
  const statusCount = Object.fromEntries(ORDER_STATUSES.map((s, i) => [s, byStatus[i].count ?? 0]));

  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(since.getTime() + i * 86400_000);
    return { key: d.toISOString().slice(0, 10), label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" }), total: 0 };
  });
  const byKey = new Map(days.map((d) => [d.key, d]));
  for (const o of sales.data ?? []) {
    if (o.status === "cancelled") continue;
    const k = new Date(o.created_at).toISOString().slice(0, 10);
    const slot = byKey.get(k);
    if (slot) slot.total += Number(o.total_pkr);
  }

  type Act = { id: string; at: string; text: string };
  const activity: Act[] = [
    ...(history.data ?? []).map((h) => ({ id: `h${h.id}`, at: h.created_at, text: `Order ${one(h.order as { reference: string } | { reference: string }[] | null)?.reference ?? ""} → ${STATUS_LABEL[h.to_status] ?? h.to_status}` })),
    ...(moves.data ?? []).map((m) => ({ id: `m${m.id}`, at: m.created_at, text: `Stock ${m.delta > 0 ? "+" : ""}${m.delta} · ${m.product_sku ?? "product"} (${m.reason.replaceAll("_", " ")})` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);

  const cards = [
    { label: "Total Products", value: products.count ?? 0, icon: Package },
    { label: "Total Orders", value: orders.count ?? 0, icon: ShoppingBag },
    { label: "Pending Orders", value: statusCount.pending, icon: Clock },
    { label: "Completed Orders", value: statusCount.delivered, icon: CheckCircle2 },
    { label: "Total Customers", value: customers.count ?? 0, icon: Users },
    { label: "Items in Stock (units)", value: totalUnits, icon: Boxes },
    { label: "Low Stock Products", value: lowStock.length, icon: AlertTriangle },
    { label: "Out of Stock Products", value: outOfStock.length, icon: PackageX },
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome${ctx.fullName ? `, ${ctx.fullName}` : ""}. Everything here is live data from your database.`}
        actions={ctx.role !== "staff" ? <><LinkButton href="/admin/products/new" variant="accent">Add product</LinkButton><LinkButton href="/admin/orders">View orders</LinkButton><LinkButton href="/admin/inventory">Adjust inventory</LinkButton><LinkButton href="/admin/settings">Settings</LinkButton></>
          : <><LinkButton href="/admin/orders" variant="accent">View orders</LinkButton><LinkButton href="/admin/inventory">Adjust inventory</LinkButton></>} />
      {denied && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">You do not have permission to open that page.</p>}
      {loadError && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Some figures could not be loaded. Check your Supabase connection and that the latest SQL migration has been run.</p>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }, n) => (
          <Card key={label} data-reveal style={{ "--i": n } as React.CSSProperties} className="card-premium p-4">
            <div className="flex items-center justify-between"><p className="text-sm font-semibold text-ink-2">{label}</p><span className="grid size-8 place-items-center rounded-lg bg-accent-soft ring-1 ring-accent/30"><Icon className="size-4 text-ink" aria-hidden /></span></div>
            <p className="mt-2 text-3xl font-extrabold" dir="ltr">{value.toLocaleString("en-US")}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Sales overview" /><div className="p-5"><SalesChart days={days} /></div></Card>
        <Card>
          <CardHeader title="Order status overview" />
          <ul className="divide-y divide-line">
            {ORDER_STATUSES.map((s) => <li key={s} className="flex items-center justify-between px-5 py-2.5"><StatusBadge status={s} /><Link href={`/admin/orders?status=${s}`} className="font-bold underline decoration-accent decoration-2 underline-offset-4" dir="ltr">{statusCount[s]}</Link></li>)}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader title="Recent orders" action={<Link href="/admin/orders" className="text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4">View all</Link>} />
          <div className="overflow-x-auto">
            <table className={tableCls}>
              <thead><tr><th className={thCls}>Order</th><th className={thCls}>Customer</th><th className={thCls}>Total</th><th className={thCls}>Status</th><th className={thCls}>Placed</th></tr></thead>
              <tbody className="divide-y divide-line">
                {(recent.data ?? []).length === 0 ? <EmptyRow colSpan={5}>No orders yet. Orders placed on the website will appear here.</EmptyRow> :
                  (recent.data ?? []).map((o) => (
                    <tr key={o.id} className="transition-colors hover:bg-page/70"><td className={tdCls}><Link href={`/admin/orders/${o.id}`} className="font-bold underline decoration-accent decoration-2 underline-offset-4" dir="ltr">{o.reference}</Link></td>
                      <td className={tdCls}>{o.customer_name}</td><td className={tdCls} dir="ltr">{formatPKR(Number(o.total_pkr))}</td><td className={tdCls}><StatusBadge status={o.status} /></td><td className={`${tdCls} whitespace-nowrap text-ink-2`}>{fmtDate(o.created_at)}</td></tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Low-stock alerts" />
            <ul className="divide-y divide-line text-sm">
              {[...outOfStock, ...lowStock].length === 0 ? <li className="px-5 py-6 text-center text-ink-2">No stock alerts.</li> :
                [...outOfStock, ...lowStock].slice(0, 8).map((i, k) => { const p = one(i.product); return (
                  <li key={k} className="flex items-center justify-between gap-3 px-5 py-2.5"><span className="min-w-0"><Link href={p ? `/admin/products/${p.id}` : "/admin/inventory"} className="block truncate font-semibold hover:underline">{p?.name_en}</Link><span className="text-xs text-ink-2" dir="ltr">{p?.sku}</span></span>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${i.quantity <= 0 ? "bg-warn-bg text-warn-fg" : "bg-accent-soft text-ink ring-1 ring-accent/50"}`} dir="ltr">{i.quantity <= 0 ? "Out" : `${i.quantity} left`}</span></li>); })}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Recent activity" />
            <ul className="divide-y divide-line text-sm">
              {activity.length === 0 ? <li className="px-5 py-6 text-center text-ink-2">Nothing yet.</li> : activity.map((a) => <li key={a.id} className="px-5 py-2.5"><p>{a.text}</p><p className="text-xs text-ink-2">{fmtDate(a.at)}</p></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
