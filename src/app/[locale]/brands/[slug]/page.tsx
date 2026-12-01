import { Suspense } from "react";
import { ListingSkeleton } from "@/components/products/ListingSkeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getBrandBySlug } from "@/lib/data/catalog";
import { parseListingParams } from "@/lib/validation/listing";
import { ProductListing } from "@/components/products/ProductListing";
import { Breadcrumbs, PageTitle } from "@/components/ui/Breadcrumbs";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const { data: b } = await getBrandBySlug(slug);
  if (!b) return {};
  const t = getDictionary(locale);
  return { title: `${t.brandsPage.partsFor} ${localized(locale, b.name, b.name_ur)}` };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const { data: brand, error } = await getBrandBySlug(slug);
  if (error) throw new Error("Could not load brand");
  if (!brand) notFound();
  const t = getDictionary(locale);
  const name = localized(locale, brand.name, brand.name_ur);
  return (
    <>
      <Breadcrumbs items={[{ label: t.detail.home, href: `/${locale}` }, { label: t.nav.brands, href: `/${locale}/brands` }, { label: name }]} />
      <PageTitle title={`${t.brandsPage.partsFor} ${name}`} />
      <Suspense fallback={<ListingSkeleton />}><ProductListing locale={locale} t={t} basePath={`/${locale}/brands/${slug}`} params={parseListingParams(await searchParams)} fixed={{ brand: slug }} /></Suspense>
    </>
  );
}
