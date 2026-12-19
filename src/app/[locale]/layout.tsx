import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/inter";
import "@fontsource/noto-nastaliq-urdu/400.css";
import "@fontsource/noto-nastaliq-urdu/700.css";
import "../globals.css";
import { getDir, isLocale, locales, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { getBrands, getBusinessSettings } from "@/lib/data/catalog";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/cart/CartProvider";
import { AnnouncementBar, BrandMarquee } from "@/components/layout/TopBars";
import { JS_FLAG_SCRIPT, RevealObserver } from "@/components/ui/RevealObserver";
import { NavProgress } from "@/components/ui/NavProgress";
import { Suspense } from "react";

export const revalidate = 60;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    title: { default: t.meta.title, template: "%s | Huzaifa Autos" },
    description: t.meta.description,
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    alternates: { languages: { en: "/en", ur: "/ur" } },
    openGraph: { title: t.meta.title, description: t.meta.description, siteName: "Huzaifa Autos", locale: locale === "ur" ? "ur_PK" : "en_PK", type: "website" },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const t = getDictionary(locale);
  const [{ data: settings }, { data: brands }] = await Promise.all([getBusinessSettings(), getBrands()]);
  const announcement = (locale === "ur" ? settings?.announcement_ur : settings?.announcement_en) || t.announcement;

  return (
    <html lang={locale} dir={getDir(locale)} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: JS_FLAG_SCRIPT }} /></head>
      <body className="font-sans antialiased">
        <RevealObserver />
        <Suspense fallback={null}><NavProgress /></Suspense>
        <CartProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">{t.nav.skip}</a>
        <AnnouncementBar text={announcement} />
        <BrandMarquee names={brands.map((b) => b.name)} />
        <Header locale={locale} t={t.nav} />
        <main id="main">{children}</main>
        <Footer locale={locale} t={t} settings={settings} />
        </CartProvider>
      </body>
    </html>
  );
}
