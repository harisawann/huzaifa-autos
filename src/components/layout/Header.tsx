"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, ShoppingCart, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/components/cart/CartProvider";

export function Header({ locale, t }: { locale: Locale; t: Dictionary["nav"] }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const { count } = useCart();
  const links = [
    { href: `/${locale}`, label: t.home },
    { href: `/${locale}/products`, label: t.products },
    { href: `/${locale}/brands`, label: t.brands },
    { href: `/${locale}/categories`, label: t.categories },
    { href: `/${locale}/about`, label: t.about },
    { href: `/${locale}/contact`, label: t.contact },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo locale={locale} light />
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-semibold text-white/85 transition hover:text-white hover:underline decoration-accent decoration-2 underline-offset-8">{l.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher locale={locale} label={t.language} ariaLabel={t.languageLabel} />
          <Link href={`/${locale}/cart`} aria-label={t.cart}
            className="relative grid size-10 place-items-center rounded-md bg-accent text-navy transition hover:brightness-95 active:scale-95">
            <ShoppingCart className="size-5" aria-hidden />
            {count > 0 && <span className="absolute -end-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold leading-5 text-navy" dir="ltr" aria-label={`${count}`}>{count > 99 ? "99+" : count}</span>}
          </Link>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? t.close : t.menu}
            className="grid size-10 place-items-center rounded-md border border-white/40 transition active:scale-95 lg:hidden">
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>
      <AnimatePresence>
        {open && (
          <motion.nav id="mobile-menu" aria-label="Mobile"
            initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/10 bg-navy lg:hidden">
            <Container className="flex flex-col py-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
                  className="border-b border-white/10 py-3 font-semibold text-white last:border-0">{l.label}</Link>
              ))}
            </Container>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
