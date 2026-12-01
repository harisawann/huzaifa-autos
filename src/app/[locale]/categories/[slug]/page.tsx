import { Suspense } from "react";
import { ListingSkeleton } from "@/components/products/ListingSkeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getCategoryBySlug } from "@/lib/data/catalog";
import { parseListingParams } from "@/lib/validation/listing";
import { ProductListing } from "@/components/products/ProductListing";
import { Breadcrumbs, PageTitle } from "@/components/ui/Breadcrumbs";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const { data: c } = await getCategoryBySlug(slug);
  if (!c) return {};
  return { title: localized(locale, c.name, c.name_ur), description: c.description ?? undefined };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const { data: cat, error } = await getCategoryBySlug(slug);
  if (error) throw new Error("Could not load category");
  if (!cat) notFound();
  const t = getDictionary(locale);
  const name = localized(locale, cat.name, cat.name_ur);
  return (
    <>
      <Breadcrumbs items={[{ label: t.detail.home, href: `/${locale}` }, { label: t.nav.categories, href: `/${locale}/categories` }, { label: name }]} />
      <PageTitle title={name} subtitle={cat.description ?? undefined} />
      <Suspense fallback={<ListingSkeleton />}><ProductListing locale={locale} t={t} basePath={`/${locale}/categories/${slug}`} params={parseListingParams(await searchParams)} fixed={{ category: slug }} /></Suspense>
    </>
  );
}
