import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Truck } from "lucide-react";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getBrands, getVehicleModels } from "@/lib/data/catalog";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/SectionHeading";
import { PageTitle } from "@/components/ui/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.brandsPage.title, description: t.brandsPage.subtitle };
}

export default async function BrandsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [brands, models] = await Promise.all([getBrands(), getVehicleModels()]);
  return (
    <>
      <PageTitle title={t.brandsPage.title} subtitle={t.brandsPage.subtitle} />
      <Container className="py-10">
        {brands.error ? <EmptyState>{t.sections.loadError}</EmptyState> : brands.data.length === 0 ? <EmptyState>{t.sections.emptyBrands}</EmptyState> : (
          <div className="grid gap-6 md:grid-cols-3">
            {brands.data.map((b) => {
              const ms = models.data.filter((m) => m.brand_slug === b.slug);
              return (
                <div key={b.id} className="rounded-lg border border-line p-6 bg-white">
                  <Link href={`/${locale}/brands/${b.slug}`} className="group flex items-center justify-between">
                    <span className="flex items-center gap-3 text-xl font-bold"><Truck className="size-6 text-warn-fg" aria-hidden />{localized(locale, b.name, b.name_ur)}</span>
                    <ArrowRight className="size-5 text-ink-2 transition group-hover:text-ink rtl:rotate-180" aria-hidden />
                  </Link>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-2">{t.brandsPage.modelsTitle}</p>
                  {ms.length === 0 ? <p className="mt-2 text-sm text-ink-2">{t.brandsPage.noModels}</p> : (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {ms.map((m) => <li key={m.id}><Link href={`/${locale}/brands/${b.slug}?model=${m.slug}`} className="inline-block rounded bg-page px-2.5 py-1 text-sm transition hover:bg-navy hover:text-white">{localized(locale, m.name, m.name_ur)}</Link></li>)}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Container>
    </>
  );
}
