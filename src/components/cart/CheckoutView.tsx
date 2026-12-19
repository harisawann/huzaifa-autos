"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import { formatPKR } from "@/lib/utils";
import { placeOrder } from "@/app/actions/orders";
import { checkoutSchema } from "@/lib/validation/checkout";
import { Container } from "@/components/ui/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useCart } from "./CartProvider";
import { useCartProducts } from "./useCartProducts";
import { computeLines } from "./CartView";

const KEY = "ha-checkout-key";
const field = "h-11 w-full rounded-md border border-ink-3 bg-white px-3 text-base aria-[invalid=true]:border-warn-fg";
const lbl = "mb-1 block text-sm font-semibold";

function newKey() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function CheckoutView({ locale, t }: { locale: Locale; t: Dictionary }) {
  const { items, clear, ready } = useCart();
  const { products, state, retry } = useCartProducts();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const submitting = useRef(false);   // blocks double clicks instantly, before React re-renders
  const [fields, setFields] = useState<Record<string, true>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const c = t.checkout;

  // One idempotency key per checkout attempt: submitting twice can only ever create ONE order.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      const k = saved && /^[a-f0-9]{32}$/.test(saved) ? saved : newKey();
      sessionStorage.setItem(KEY, k);
      setKey(k);
    } catch { setKey(newKey()); }
  }, []);

  if (!ready || state === "loading") return <Container className="py-16"><div className="skeleton h-40 rounded-lg" aria-busy="true" /></Container>;
  if (items.length === 0) {
    return (
      <Container className="py-20 text-center">
        <h2 className="text-xl font-bold">{c.emptyTitle}</h2>
        <ButtonLink href={`/${locale}/products`} className="mt-6">{t.cart.continueShopping}</ButtonLink>
      </Container>
    );
  }
  if (state === "error") return <Container className="py-20 text-center"><p className="text-ink-2">{t.cart.loadError}</p><Button onClick={retry} className="mt-4">{t.cart.retry}</Button></Container>;

  const { lines, subtotal, blocked } = computeLines(items, products);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current) { setMessage(c.errors.busy); return; }
    const form = new FormData(e.currentTarget);
    const customer = { name: String(form.get("name") ?? ""), phone: String(form.get("phone") ?? ""), city: String(form.get("city") ?? ""), address: String(form.get("address") ?? ""), notes: String(form.get("notes") ?? "") };
    const website = String(form.get("website") ?? "");
    const parsed = checkoutSchema.safeParse(customer);
    if (!parsed.success) {
      setFields(Object.fromEntries(parsed.error.issues.map((i) => [i.message, true])));
      setMessage(null);
      return;
    }
    setFields({}); setMessage(null);
    submitting.current = true;
    startTransition(async () => {
      try {
        const res = await placeOrder({ customer, items, idempotencyKey: key, website });
        if (res.ok) {
          try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
          clear();
          router.push(`/${locale}/order/${res.orderId}`);
          return; // keep the lock: we are leaving this page
        }
        if (res.code === "VALIDATION") { setFields(res.fields); setMessage(c.errors.generic); }
        else if (res.code === "STOCK") setMessage(`${c.errors.stock} ${res.sku}`);
        else if (res.code === "UNAVAILABLE") setMessage(c.errors.unavailable);
        else if (res.code === "EMPTY") setMessage(c.errors.empty);
        else setMessage(c.errors.generic);
      } catch {
        setMessage(c.errors.generic);
      }
      submitting.current = false;
    });
  }

  const err = (k: keyof typeof c.errors) => fields[k] && <p role="alert" className="mt-1 inline-block rounded bg-warn-bg px-2 py-0.5 text-sm text-ink">{c.errors[k]}</p>;
  return (
    <Container className="py-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
        <form onSubmit={onSubmit} noValidate className="space-y-5 rounded-xl border border-line p-5 shadow-[var(--shadow-card)] sm:p-6 bg-white">
          <h2 className="text-lg font-bold">{c.details}</h2>
          <div><label className={lbl} htmlFor="name">{c.name}</label><input id="name" name="name" autoComplete="name" aria-invalid={fields.name ? true : undefined} className={field} maxLength={100} />{err("name")}</div>
          <div><label className={lbl} htmlFor="phone">{c.phone}</label><input id="phone" name="phone" type="tel" dir="ltr" autoComplete="tel" inputMode="tel" aria-invalid={fields.phone ? true : undefined} className={`${field} text-start`} maxLength={20} />{err("phone")}</div>
          <div><label className={lbl} htmlFor="city">{c.city}</label><input id="city" name="city" autoComplete="address-level2" aria-invalid={fields.city ? true : undefined} className={field} maxLength={80} />{err("city")}</div>
          <div><label className={lbl} htmlFor="address">{c.address}</label><textarea id="address" name="address" rows={3} autoComplete="street-address" aria-invalid={fields.address ? true : undefined} className={`${field} h-auto py-2`} maxLength={500} />{err("address")}</div>
          <div><label className={lbl} htmlFor="notes">{c.notes}</label><textarea id="notes" name="notes" rows={2} aria-invalid={fields.notes ? true : undefined} className={`${field} h-auto py-2`} maxLength={1000} />{err("notes")}</div>
          {/* Honeypot: hidden from people, tempting to bots */}
          <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          {message && <p role="alert" className="rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold text-ink">{message}</p>}
          <p className="text-sm text-ink-2">{c.info}</p>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="accent" size="lg" loading={pending} disabled={blocked || !key}>{pending ? c.placing : c.placeOrder}</Button>
            <ButtonLink href={`/${locale}/cart`} variant="outline" size="lg">{c.backToCart}</ButtonLink>
          </div>
          {blocked && <p role="alert" className="rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold text-ink">{t.cart.blockedNote}</p>}
        </form>

        <aside className="h-fit rounded-xl border border-line border-t-2 border-t-accent p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-24 bg-white">
          <h2 className="text-lg font-bold">{c.summary}</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {lines.map(({ item, product, lineTotal, ok }) => (
              <li key={item.productId} className="flex justify-between gap-3">
                <span className={ok ? "" : "font-semibold text-warn-fg"}>{product ? localized(locale, product.name_en, product.name_ur) : t.cart.unavailable} <span dir="ltr" className="text-ink-2">× {item.quantity}</span></span>
                <span className="shrink-0 font-semibold" dir="ltr">{product ? formatPKR(lineTotal) : ""}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-line pt-3 text-base"><span className="font-bold">{t.cart.total}</span><span className="font-extrabold" dir="ltr">{formatPKR(subtotal)}</span></div>
          <p className="mt-3 text-xs text-ink-2">{t.cart.priceNote}</p>
        </aside>
      </div>
    </Container>
  );
}
