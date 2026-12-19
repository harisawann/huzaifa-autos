import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, Clock, MapPin, MessageCircle, Phone, Search, Settings, Truck } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import type { Brand, BusinessSettings, Category, ProductCardData } from "@/types/catalog";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, ErrorState, SectionHeading } from "@/components/ui/SectionHeading";
import { storageUrl } from "@/lib/supabase/public";
import { ProductCard } from "@/components/products/ProductCard";
import { whatsappUrl } from "@/lib/whatsapp";

type Common = { locale: Locale; t: Dictionary };

export function BrandsSection({ locale, t, brands, error }: Common & { brands: Brand[]; error: boolean }) {
  return (
    <section id="brands" className="scroll-mt-20 py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={t.sections.brandsEyebrow} title={t.sections.brandsTitle} subtitle={t.sections.brandsSubtitle} href={`/${locale}/brands`} linkLabel={t.sections.viewAll} />
        {error ? <ErrorState retryLabel={t.errors.retry}>{t.sections.loadError}</ErrorState> : brands.length === 0 ? <EmptyState>{t.sections.emptyBrands}</EmptyState> : (
          <div className="grid gap-5 sm:grid-cols-3">
            {brands.map((b, i) => {
              const logo = storageUrl(b.logo_path);
              return (
                <Reveal key={b.id} delay={i * 0.08}>
                  <Link href={`/${locale}/brands/${b.slug}`} className="card-premium card-3d card-layered group flex items-center justify-between p-6">
                    <span className="flex items-center gap-4">
                      <span className="relative grid size-14 place-items-center overflow-hidden rounded-xl bg-navy text-accent">
                        {logo ? <Image src={logo} alt="" fill sizes="56px" className="object-contain p-1.5" /> : <Truck className="size-7" aria-hidden />}
                      </span>
                      <span className="text-xl font-extrabold tracking-tight">{localized(locale, b.name, b.name_ur)}</span>
                    </span>
                    <span className="card-cta grid size-9 place-items-center rounded-full bg-page" aria-hidden><ArrowRight className="size-4 rtl:rotate-180" /></span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

export function CategoriesSection({ locale, t, categories, error }: Common & { categories: Category[]; error: boolean }) {
  return (
    <section className="relative bg-white py-16 sm:py-20">
      <div className="bg-dots pointer-events-none absolute inset-0" aria-hidden />
      <Container className="relative">
        <SectionHeading eyebrow={t.sections.categoriesEyebrow} title={t.sections.categoriesTitle} subtitle={t.sections.categoriesSubtitle} href={`/${locale}/categories`} linkLabel={t.sections.viewAll} />
        {error ? <ErrorState retryLabel={t.errors.retry}>{t.sections.loadError}</ErrorState> : categories.length === 0 ? <EmptyState>{t.sections.emptyCategories}</EmptyState> : (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((c, i) => {
              const photo = storageUrl(c.image_path);
              return (
                <Reveal key={c.id} delay={Math.min(i, 7) * 0.05} className="h-full">
                  <Link href={`/${locale}/categories/${c.slug}`} className="card-premium card-3d group flex h-full flex-col">
                    <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-accent-soft to-page">
                      {photo ? <Image src={photo} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw" className="zoom object-cover" />
                        : <span className="absolute inset-0 grid place-items-center text-warn-fg/70"><Settings className="zoom size-10" aria-hidden /></span>}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <span className="font-bold leading-snug">{localized(locale, c.name, c.name_ur)}</span>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 transition-colors group-hover:text-ink">
                        {t.sections.viewProducts}
                        <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}

export function FeaturedSection({ locale, t, products, error }: Common & { products: ProductCardData[]; error: boolean }) {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={t.sections.featuredEyebrow} title={t.sections.featuredTitle} subtitle={t.sections.featuredSubtitle} href={`/${locale}/products`} linkLabel={t.sections.viewAll} />
        {error ? <ErrorState retryLabel={t.errors.retry}>{t.sections.loadError}</ErrorState> : products.length === 0 ? <EmptyState>{t.sections.emptyProducts}</EmptyState> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 0.07} className="h-full"><ProductCard product={p} locale={locale} t={t} /></Reveal>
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
    <section className="relative overflow-hidden bg-navy py-16 text-white sm:py-20">
      <div className="bg-grid-dark bg-glow pointer-events-none absolute inset-0" aria-hidden />
      <div className="hazard absolute inset-x-0 top-0" aria-hidden />
      <Container className="relative">
        <SectionHeading light title={t.why.title} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.why.items.map((item, i) => {
            const Icon = whyIcons[i] ?? Truck;
            return (
              <Reveal key={item.title} delay={i * 0.08} className="h-full">
                <div className="group h-full rounded-xl border border-white/10 bg-white/[0.04] p-6 transition duration-300 hover:-translate-y-1 hover:border-accent/60 hover:bg-white/[0.07]">
                  <span className="grid size-12 place-items-center rounded-xl bg-accent/15 text-accent transition group-hover:bg-accent group-hover:text-navy"><Icon className="size-6" aria-hidden /></span>
                  <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{item.text}</p>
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
    <section className="py-16 sm:py-20">
      <Container>
        <SectionHeading eyebrow={t.sections.shopEyebrow} title={t.shop.title} subtitle={t.shop.subtitle} />
        {rows.length === 0 ? <EmptyState>{t.shop.comingSoon}</EmptyState> : (
          <div className="grid gap-4 md:grid-cols-3">
            {rows.map((r, i) => (
              <Reveal key={r.label} delay={i * 0.08} className="h-full">
                <div className="card-premium flex h-full gap-4 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-warn-fg"><r.icon className="size-5" aria-hidden /></span>
                  <div><p className="text-sm font-semibold text-ink-2">{r.label}</p><p className="mt-1 whitespace-pre-line font-medium" dir={r.ltr ? "ltr" : undefined}>{r.value}</p></div>
                </div>
              </Reveal>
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
        <div className="relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl bg-ok-fg p-8 text-white shadow-lg md:flex-row md:items-center"><div className="bg-grid-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden />
          <div className="relative max-w-2xl">
            <h2 className="text-2xl font-bold">{t.whatsapp.title}</h2>
            <p className="mt-2 text-white/90">{t.whatsapp.text}</p>
            <p className="mt-2 text-xs text-white/75">{t.whatsapp.note}</p>
          </div>
          <ButtonLink href={url} external size="lg" className="relative bg-white !text-ok-fg hover:bg-page">
            <MessageCircle className="size-5" aria-hidden />{t.whatsapp.button}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
