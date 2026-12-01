import Link from "next/link";
import { ArrowRight, BadgeCheck, Clock, MapPin, MessageCircle, Phone, Search, Truck } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import type { Brand, BusinessSettings, Category, ProductCardData } from "@/types/catalog";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, SectionHeading } from "@/components/ui/SectionHeading";
import { ProductCard } from "@/components/products/ProductCard";
import { whatsappUrl } from "@/lib/whatsapp";

type Common = { locale: Locale; t: Dictionary };

export function BrandsSection({ locale, t, brands, error }: Common & { brands: Brand[]; error: boolean }) {
  return (
    <section id="brands" className="scroll-mt-20 py-16">
      <Container>
        <SectionHeading title={t.sections.brandsTitle} subtitle={t.sections.brandsSubtitle} href={`/${locale}/brands`} linkLabel={t.sections.viewAll} />
        {error ? <EmptyState>{t.sections.loadError}</EmptyState> : brands.length === 0 ? <EmptyState>{t.sections.emptyBrands}</EmptyState> : (
          <div className="grid gap-4 sm:grid-cols-3">
            {brands.map((b, i) => (
              <Reveal key={b.id} delay={i * 0.08}>
                <Link href={`/${locale}/brands/${b.slug}`}
                  className="group flex items-center justify-between rounded-lg border border-line bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-lg">
                  <span className="flex items-center gap-4">
                    <span className="grid size-12 place-items-center rounded bg-page text-ink"><Truck className="size-6" aria-hidden /></span>
                    <span className="text-xl font-bold">{localized(locale, b.name, b.name_ur)}</span>
                  </span>
                  <ArrowRight className="size-5 text-ink-2 transition group-hover:text-ink rtl:rotate-180" aria-hidden />
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

export function CategoriesSection({ locale, t, categories, error }: Common & { categories: Category[]; error: boolean }) {
  return (
    <section className="bg-white py-16">
      <Container>
        <SectionHeading title={t.sections.categoriesTitle} subtitle={t.sections.categoriesSubtitle} href={`/${locale}/categories`} linkLabel={t.sections.viewAll} />
        {error ? <EmptyState>{t.sections.loadError}</EmptyState> : categories.length === 0 ? <EmptyState>{t.sections.emptyCategories}</EmptyState> : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((c, i) => (
              <Reveal key={c.id} delay={Math.min(i, 7) * 0.05}>
                <Link href={`/${locale}/categories/${c.slug}`}
                  className="group flex h-full flex-col justify-between rounded-lg border border-line bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-md">
                  <span className="font-semibold">{localized(locale, c.name, c.name_ur)}</span>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
                    {t.sections.viewProducts}
                    <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

export function FeaturedSection({ locale, t, products, error }: Common & { products: ProductCardData[]; error: boolean }) {
  return (
    <section className="py-16">
      <Container>
        <SectionHeading title={t.sections.featuredTitle} subtitle={t.sections.featuredSubtitle} href={`/${locale}/products`} linkLabel={t.sections.viewAll} />
        {error ? <EmptyState>{t.sections.loadError}</EmptyState> : products.length === 0 ? <EmptyState>{t.sections.emptyProducts}</EmptyState> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <Reveal key={p.id} delay={Math.min(i, 7) * 0.05}><ProductCard product={p} locale={locale} t={t} /></Reveal>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

const whyIcons = [Truck, Search, BadgeCheck, MessageCircle];

export function WhySection({ t }: { t: Dictionary }) {
  return (
    <section className="bg-navy py-16 text-white">
      <Container>
        <div className="mb-10"><div className="mb-3 h-1 w-10 bg-accent" aria-hidden /><h2 className="text-2xl font-bold sm:text-3xl">{t.why.title}</h2></div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.why.items.map((item, i) => {
            const Icon = whyIcons[i] ?? Truck;
            return (
              <Reveal key={item.title} delay={i * 0.08}>
                <div className="h-full rounded-lg border border-white/10 p-6">
                  <Icon className="size-7 text-accent" aria-hidden />
                  <h3 className="mt-4 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm text-white/70">{item.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function ShopSection({ t, settings }: { t: Dictionary; settings: BusinessSettings | null }) {
  const rows = [
    { icon: MapPin, label: t.shop.address, value: settings?.shop_address },
    { icon: Phone, label: t.shop.phone, value: settings?.phone, ltr: true },
    { icon: Clock, label: t.shop.hours, value: settings?.opening_hours },
  ].filter((r) => r.value);
  return (
    <section className="py-16">
      <Container>
        <SectionHeading title={t.shop.title} subtitle={t.shop.subtitle} />
        {rows.length === 0 ? <EmptyState>{t.shop.comingSoon}</EmptyState> : (
          <div className="grid gap-4 md:grid-cols-3">
            {rows.map((r) => (
              <div key={r.label} className="flex gap-4 rounded-lg border border-line p-5 bg-white">
                <r.icon className="mt-1 size-6 shrink-0 text-warn-fg" aria-hidden />
                <div><p className="text-sm font-semibold text-ink-2">{r.label}</p><p className="mt-1 whitespace-pre-line font-medium" dir={r.ltr ? "ltr" : undefined}>{r.value}</p></div>
              </div>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}

export function WhatsAppSection({ t, settings }: { t: Dictionary; settings: BusinessSettings | null }) {
  const url = whatsappUrl(settings?.whatsapp_number, t.whatsapp.generalMessage);
  if (!url) return null; // No number configured yet: hide rather than show a broken button.
  return (
    <section className="pb-4">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-ok-fg p-8 text-white md:flex-row md:items-center">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold">{t.whatsapp.title}</h2>
            <p className="mt-2 text-white/90">{t.whatsapp.text}</p>
            <p className="mt-2 text-xs text-white/75">{t.whatsapp.note}</p>
          </div>
          <ButtonLink href={url} external size="lg" className="bg-white !text-ok-fg hover:bg-page">
            <MessageCircle className="size-5" aria-hidden />{t.whatsapp.button}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
