"use client";
import Image from "next/image";
import Link from "next/link";
import { ImageOff, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import { storageUrl } from "@/lib/supabase/public";
import { formatPKR } from "@/lib/utils";
import { Container } from "@/components/ui/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useCart } from "./CartProvider";
import { useCartProducts } from "./useCartProducts";

export function computeLines(items: { productId: string; quantity: number }[], products: Map<string, import("@/types/catalog").ProductCardData>) {
  const lines = items.map((i) => {
    const p = products.get(i.productId);
    const available = Boolean(p) && (p?.quantity ?? 0) > 0;
    const ok = available && i.quantity <= (p?.quantity ?? 0);
    return { item: i, product: p, available, ok, lineTotal: p ? p.price_pkr * i.quantity : 0 };
  });
  return { lines, subtotal: lines.filter((l) => l.ok).reduce((s, l) => s + l.lineTotal, 0), blocked: lines.some((l) => !l.ok) };
}

export function CartView({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { items, setQuantity, remove } = useCart();
  const { products, state, retry } = useCartProducts();
  const c = t.cart;

  if (state === "loading" && items.length === 0) return <Container className="py-16"><div className="skeleton h-40 rounded-lg" /></Container>;
  if (items.length === 0) {
    return (
      <Container className="page-in py-20 text-center">
        <ShoppingCart className="mx-auto size-12 text-ink-2" aria-hidden />
        <h2 className="mt-4 text-xl font-bold">{c.empty}</h2>
        <p className="mt-1 text-ink-2">{c.emptyText}</p>
        <ButtonLink href={`/${locale}/products`} className="mt-6">{c.continueShopping}</ButtonLink>
      </Container>
    );
  }
  if (state === "error") {
    return (
      <Container className="py-20 text-center">
        <p className="text-ink-2">{c.loadError}</p>
        <Button onClick={retry} className="mt-4">{c.retry}</Button>
      </Container>
    );
  }
  if (state === "loading") return <Container className="py-16"><div className="skeleton h-40 rounded-lg" aria-busy="true" /></Container>;

  const { lines, subtotal, blocked } = computeLines(items, products);
  return (
    <Container className="py-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white shadow-[var(--shadow-card)]">
          {lines.map(({ item, product, available, ok, lineTotal }) => {
            const name = product ? localized(locale, product.name_en, product.name_ur) : "";
            const img = product ? storageUrl(product.image_path) : null;
            const max = product?.quantity ?? 0;
            return (
              <li key={item.productId} className="flex gap-4 p-4 transition-colors hover:bg-page/60">
                <div className="relative size-24 shrink-0 overflow-hidden rounded bg-page">
                  {img ? <Image src={img} alt={name} fill sizes="96px" className="object-cover" /> : <div className="grid h-full place-items-center text-ink-2"><ImageOff className="size-6" aria-hidden /></div>}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  {product ? (
                    <Link href={`/${locale}/products/${product.slug}`} className="font-semibold hover:underline decoration-accent decoration-2 underline-offset-4">{name}</Link>
                  ) : <span className="font-semibold text-ink-2">{c.unavailable}</span>}
                  {product && <p className="text-xs text-ink-2" dir="ltr">{t.product.sku}: {product.sku}</p>}
                  {product && <p className="mt-1 text-sm" dir="ltr">{formatPKR(product.price_pkr)}{product.regular_price_pkr != null && <s className="ms-2 text-ink-3">{formatPKR(product.regular_price_pkr)}</s>}</p>}
                  {!ok && <p role="alert" className="mt-1 inline-block w-fit rounded bg-warn-bg px-2 py-0.5 text-sm font-semibold text-ink">{!product ? c.unavailable : !available ? c.outOfStock : `${c.onlyLeft} ${max}`}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center rounded-md border border-ink-3" dir="ltr">
                      <button type="button" aria-label={t.detail.decrease} disabled={item.quantity <= 1} onClick={() => setQuantity(item.productId, item.quantity - 1)} className="grid size-9 place-items-center hover:bg-page active:scale-95 disabled:opacity-40"><Minus className="size-4" /></button>
                      <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{item.quantity}</span>
                      <button type="button" aria-label={t.detail.increase} disabled={!product || item.quantity >= max} onClick={() => setQuantity(item.productId, item.quantity + 1)} className="grid size-9 place-items-center hover:bg-page active:scale-95 disabled:opacity-40"><Plus className="size-4" /></button>
                    </div>
                    <p className="font-bold" dir="ltr">{product ? formatPKR(lineTotal) : ""}</p>
                    <button type="button" onClick={() => remove(item.productId)} className="inline-flex items-center gap-1 rounded text-sm text-ink-2 transition hover:text-ink hover:underline"><Trash2 className="size-4" aria-hidden />{c.remove}</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit rounded-xl border border-line border-t-2 border-t-accent p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-24 bg-white">
          <h2 className="text-lg font-bold">{t.checkout.summary}</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-2">{c.subtotal}</dt><dd className="font-semibold" dir="ltr">{formatPKR(subtotal)}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">{c.total}</dt><dd className="font-extrabold" dir="ltr">{formatPKR(subtotal)}</dd></div>
          </dl>
          {blocked && <p role="alert" className="mt-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold text-ink">{c.blockedNote}</p>}
          <p className="mt-4 text-xs text-ink-2">{c.priceNote}</p>
          <p className="mt-1 text-xs text-ink-2">{c.deliveryNote}</p>
          {blocked ? <Button disabled className="mt-5 w-full" size="lg">{c.checkout}</Button> : <ButtonLink href={`/${locale}/checkout`} variant="accent" size="lg" className="mt-5 w-full">{c.checkout}</ButtonLink>}
          <ButtonLink href={`/${locale}/products`} variant="outline" className="mt-2 w-full">{c.continueShopping}</ButtonLink>
        </aside>
      </div>
    </Container>
  );
}
