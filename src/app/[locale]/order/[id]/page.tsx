import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { z } from "zod";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPKR } from "@/lib/utils";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).confirmation.title, robots: { index: false, follow: false } } : {};
}

type OrderRow = {
  reference: string; status: keyof ReturnType<typeof getDictionary>["confirmation"]["statuses"]; customer_name: string; city: string; total_pkr: number;
  order_items: { id: string; sku: string; product_name: string; unit_price_pkr: number; quantity: number; line_total_pkr: number }[];
};

/**
 * Anyone with the (unguessable, random UUID) link can see this page, and nobody else.
 * It deliberately omits phone and full address. The sequential reference (HA-1001) is NOT usable to look orders up.
 */
export default async function OrderConfirmationPage({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  if (!z.string().uuid().safeParse(id).success) notFound();
  const t = getDictionary(locale);
  const c = t.confirmation;

  const { data, error } = await createAdminClient().from("orders")
    .select("reference,status,customer_name,city,total_pkr,order_items(id,sku,product_name,unit_price_pkr,quantity,line_total_pkr)")
    .eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load order");
  if (!data) notFound();
  const o = data as unknown as OrderRow;

  return (
    <Container className="max-w-3xl py-12">
      <div className="rounded-lg border border-line p-6 sm:p-8 bg-white">
        <CircleCheck className="size-12 text-ok-fg" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold">{c.title}</h1>
        <p className="mt-1 text-ink-2">{c.thanks}</p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-3">
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{c.reference}</dt><dd className="mt-1 text-xl font-extrabold" dir="ltr">{o.reference}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{c.status}</dt><dd className="mt-1 font-semibold">{c.statuses[o.status] ?? o.status}</dd></div>
          <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-2">{c.deliveryTo}</dt><dd className="mt-1 font-semibold">{o.customer_name}, {o.city}</dd></div>
        </dl>
        <h2 className="mt-8 font-bold">{c.items}</h2>
        <ul className="mt-2 divide-y divide-line text-sm">
          {o.order_items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-2.5">
              <span>{i.product_name} <span className="text-ink-2" dir="ltr">({i.sku}) × {i.quantity}</span></span>
              <span className="shrink-0 font-semibold" dir="ltr">{formatPKR(Number(i.line_total_pkr))}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-line pt-3 text-lg"><span className="font-bold">{c.total}</span><span className="font-extrabold" dir="ltr">{formatPKR(Number(o.total_pkr))}</span></div>
        <p className="mt-6 rounded bg-page p-4 text-sm text-ink-2">{c.next}</p>
        <ButtonLink href={`/${locale}/products`} className="mt-6">{t.cart.continueShopping}</ButtonLink>
      </div>
    </Container>
  );
}
