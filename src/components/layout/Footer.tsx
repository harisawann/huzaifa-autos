import Link from "next/link";
import { MapPin, Phone, Mail } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { BusinessSettings } from "@/types/catalog";
import { Container } from "@/components/ui/Container";
import { Logo } from "./Logo";

export function Footer({ locale, t, settings }: { locale: Locale; t: Dictionary; settings: BusinessSettings | null }) {
  const col = "mb-3 text-sm font-bold uppercase tracking-wider text-white";
  const link = "block w-fit py-1 text-sm text-white/70 transition hover:translate-x-1 hover:text-accent rtl:hover:-translate-x-1";
  return (
    <footer className="relative mt-20 overflow-hidden bg-navy text-white">
      <div className="hazard absolute inset-x-0 top-0" aria-hidden />
      <div className="bg-grid-dark pointer-events-none absolute inset-0" aria-hidden />
      <Container className="relative grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo locale={locale} light />
          <p className="mt-4 max-w-sm text-sm text-white/70">{t.footer.about}</p>
        </div>
        <div>
          <h3 className={col}>{t.footer.explore}</h3>
          <Link className={link} href={`/${locale}/products`}>{t.nav.products}</Link>
          <Link className={link} href={`/${locale}/brands`}>{t.nav.brands}</Link>
          <Link className={link} href={`/${locale}/categories`}>{t.nav.categories}</Link>
        </div>
        <div>
          <h3 className={col}>{t.footer.contact}</h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li className="flex gap-2"><MapPin className="mt-1 size-4 shrink-0" aria-hidden />{settings?.shop_address ?? "Talagang, Pakistan"}</li>
            {settings?.phone && <li className="flex gap-2"><Phone className="mt-1 size-4 shrink-0" aria-hidden /><span dir="ltr">{settings.phone}</span></li>}
            {settings?.email && <li className="flex gap-2"><Mail className="mt-1 size-4 shrink-0" aria-hidden /><span dir="ltr">{settings.email}</span></li>}
          </ul>
        </div>
      </Container>
      <div className="relative border-t border-white/10">
        <Container className="flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-white/60">
          <p>© {new Date().getFullYear()} Huzaifa Autos. {t.footer.rights}</p>
          <div className="flex gap-4">
            <Link href={`/${locale}/about`} className="transition hover:text-accent">{t.nav.about}</Link>
            <Link href={`/${locale}/privacy`} className="transition hover:text-accent">{t.footer.privacy}</Link>
            <Link href={`/${locale}/terms`} className="transition hover:text-accent">{t.footer.terms}</Link>
          </div>
        </Container>
      </div>
    </footer>
  );
}
