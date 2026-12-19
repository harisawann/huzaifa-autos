"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShoppingCart, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Container } from "@/components/ui/Container";
import { useCart } from "@/components/cart/CartProvider";

export function Header({ locale, t }: { locale: Locale; t: Dictionary["nav"] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { count } = useCart();
  const links = [
    { href: `/${locale}`, label: t.home },
    { href: `/${locale}/products`, label: t.products },
    { href: `/${locale}/brands`, label: t.brands },
    { href: `/${locale}/categories`, label: t.categories },
    { href: `/${locale}/about`, label: t.about },
    { href: `/${locale}/contact`, label: t.contact },
  ];
  // Close the mobile menu after navigating.
  useEffect(() => { setOpen(false); }, [pathname]);
  const isActive = (href: string) => (href === `/${locale}` ? pathname === href : pathname?.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy/95 text-white shadow-[0_1px_0_0_rgb(245_160_0/0.5)] backdrop-blur supports-[backdrop-filter]:bg-navy/90">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo locale={locale} light />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
              className="nav-link text-sm font-semibold text-white/80 transition-colors hover:text-white aria-[current=page]:text-white">{l.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher locale={locale} label={t.language} ariaLabel={t.languageLabel} />
          <Link href={`/${locale}/cart`} aria-label={t.cart}
            className="btn-lift relative grid size-10 place-items-center rounded-md bg-accent text-navy hover:brightness-95 active:scale-95">
            <ShoppingCart className="size-5" aria-hidden />
            {count > 0 && <span key={count} className="badge-pop absolute -end-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold leading-5 text-navy" dir="ltr" aria-label={`${count}`}>{count > 99 ? "99+" : count}</span>}
          </Link>
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="mobile-menu"
            aria-label={open ? t.close : t.menu}
            className="grid size-10 place-items-center rounded-md border border-white/40 transition hover:bg-white/10 active:scale-95 lg:hidden">
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </Container>
      <nav id="mobile-menu" aria-label="Mobile" className="collapse border-t border-white/10 bg-navy lg:hidden" data-open={open} aria-hidden={!open} inert={!open}>
        <div>
          <Container className="flex flex-col py-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
                className="border-b border-white/10 py-3.5 font-semibold text-white/85 transition-colors last:border-0 active:bg-white/5 aria-[current=page]:text-accent">{l.label}</Link>
            ))}
          </Container>
        </div>
      </nav>
    </header>
  );
}
