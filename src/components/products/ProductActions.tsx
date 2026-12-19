"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, MessageCircle, Minus, Plus, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { whatsappUrl } from "@/lib/whatsapp";

type Labels = { addToCart: string; added: string; viewCart: string; outOfStock: string; cartHref: string; quantity: string; increase: string; decrease: string; whatsappInquiry: string; whatsappNote: string; inquiryIntro: string; productLabel: string; quantityLabel: string; linkLabel: string };

/** Quantity selector + WhatsApp inquiry (prefilled with product, SKU, quantity and link). */
export function ProductActions({ productId, name, sku, url, whatsappNumber, maxQty, labels }: {
  productId: string; name: string; sku: string; url: string; whatsappNumber: string | null; maxQty: number; labels: Labels;
}) {
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const cart = useCart();
  const inCart = cart.items.find((i) => i.productId === productId)?.quantity ?? 0;
  const max = Math.max(maxQty, 1);
  const canBuy = maxQty > 0;
  const clamp = (n: number) => Math.min(Math.max(Number.isFinite(n) ? Math.floor(n) : 1, 1), max);
  const message = `${labels.inquiryIntro}\n${labels.productLabel}: ${name}\nSKU: ${sku}\n${labels.quantityLabel}: ${qty}\n${labels.linkLabel}: ${url}`;
  const wa = whatsappUrl(whatsappNumber, message);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="qty" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-2">{labels.quantity}</label>
        <div className="inline-flex items-center rounded-md border border-ink-3" dir="ltr">
          <button type="button" onClick={() => setQty((q) => clamp(q - 1))} disabled={qty <= 1} aria-label={labels.decrease} className="grid size-11 place-items-center transition hover:bg-page active:scale-95 disabled:opacity-40"><Minus className="size-4" /></button>
          <input id="qty" type="number" inputMode="numeric" min={1} max={max} value={qty} onChange={(e) => setQty(clamp(Number(e.target.value)))} className="h-11 w-16 border-x border-ink-3 text-center font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
          <button type="button" onClick={() => setQty((q) => clamp(q + 1))} disabled={qty >= max} aria-label={labels.increase} className="grid size-11 place-items-center transition hover:bg-page active:scale-95 disabled:opacity-40"><Plus className="size-4" /></button>
        </div>
      </div>
      {canBuy ? (
        <div>
          <button type="button" onClick={() => { cart.add(productId, qty, maxQty); setJustAdded(true); setTimeout(() => setJustAdded(false), 2500); }}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-6 font-semibold text-ink transition btn-lift hover:brightness-95 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2">
            {justAdded ? <Check className="size-5 check-in" aria-hidden /> : <ShoppingCart className="size-5" aria-hidden />}{labels.addToCart}
          </button>
          <p className="mt-2 min-h-5 text-sm font-semibold text-ok-fg" role="status" aria-live="polite">
            {justAdded ? <>{labels.added} · <Link href={labels.cartHref} className="underline">{labels.viewCart}</Link></> : inCart > 0 ? `${inCart} ✓` : ""}
          </p>
        </div>
      ) : <p className="font-semibold text-ink-2">{labels.outOfStock}</p>}
      {wa && (
        <div>
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-ok-fg px-6 font-semibold text-white transition btn-lift hover:brightness-110 active:scale-[0.97]">
            <MessageCircle className="size-5" aria-hidden />{labels.whatsappInquiry}
          </a>
          <p className="mt-2 max-w-md text-xs text-ink-2">{labels.whatsappNote}</p>
        </div>
      )}
    </div>
  );
}
