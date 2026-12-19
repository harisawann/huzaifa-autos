import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="page-in mb-6 flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold tracking-tight"><span className="me-2 inline-block h-5 w-1 rounded bg-accent align-[-2px]" aria-hidden />{title}</h1>{subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, ...p }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-xl border border-line bg-white shadow-[var(--shadow-card)]", className)} {...p} />;
}
export function CardHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3"><h2 className="font-bold">{title}</h2>{action}</div>;
}

const btn = "inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2";
export const btnPrimary = `${btn} h-10 bg-navy px-4 text-white hover:bg-navy-2 hover:shadow-md`;
export const btnAccent = `${btn} h-10 bg-accent px-4 text-ink hover:brightness-95 hover:shadow-md`;
export const btnOutline = `${btn} h-10 border border-ink-3 bg-white px-4 text-ink hover:border-ink hover:bg-page`;
export const inputCls = "h-10 w-full rounded-md border border-ink-3 bg-white px-3 text-sm aria-[invalid=true]:border-warn-fg";
export const textareaCls = "w-full rounded-md border border-ink-3 bg-white px-3 py-2 text-sm aria-[invalid=true]:border-warn-fg";
export const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-2";

export function LinkButton({ href, variant = "outline", children }: { href: string; variant?: "primary" | "accent" | "outline"; children: React.ReactNode }) {
  return <Link href={href} className={variant === "primary" ? btnPrimary : variant === "accent" ? btnAccent : btnOutline}>{children}</Link>;
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className={labelCls} htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
      {error && <p role="alert" className="mt-1 inline-block rounded bg-warn-bg px-2 py-0.5 text-xs font-semibold text-ink">{error}</p>}
    </div>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return <tr><td colSpan={colSpan} className="px-5 py-10 text-center text-sm text-ink-2">{children}</td></tr>;
}

export const tableCls = "w-full text-sm";
export const thCls = "whitespace-nowrap bg-page px-4 py-2.5 text-start text-xs font-semibold uppercase tracking-wide text-ink-2";
export const tdCls = "px-4 py-3 align-middle transition-colors";

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending", confirmed: "Confirmed", processing: "Processing", shipped: "Shipped",
  out_for_delivery: "Out for delivery", delivered: "Delivered", cancelled: "Cancelled",
};
const STATUS_STYLE: Record<string, string> = {
  pending: "bg-warn-bg text-warn-fg", confirmed: "bg-accent-soft text-ink border border-accent/40",
  processing: "bg-accent-soft text-ink border border-accent/40", shipped: "bg-navy text-white",
  out_for_delivery: "bg-navy text-white", delivered: "bg-ok-bg text-ok-fg", cancelled: "bg-page text-ink-2 border border-line",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[status] ?? "bg-page text-ink-2")}>{STATUS_LABEL[status] ?? status}</span>;
}
export function StockBadge({ quantity, threshold }: { quantity: number; threshold: number }) {
  if (quantity <= 0) return <span className="inline-block rounded-full bg-warn-bg px-2.5 py-0.5 text-xs font-semibold text-warn-fg">Out of stock</span>;
  if (quantity <= threshold) return <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-ink ring-1 ring-accent/50">Low stock</span>;
  return <span className="inline-block rounded-full bg-ok-bg px-2.5 py-0.5 text-xs font-semibold text-ok-fg">In stock</span>;
}

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });
export const fmtDate = (iso: string | null | undefined) => (iso ? fmt.format(new Date(iso)) : "—");
