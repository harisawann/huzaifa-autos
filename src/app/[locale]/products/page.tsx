import { Suspense } from "react";
import { ListingSkeleton } from "@/components/products/ListingSkeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { parseListingParams } from "@/lib/validation/listing";
import { ProductListing } from "@/components/products/ProductListing";
import { PageTitle } from "@/components/ui/Breadcrumbs";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.listing.allProductsTitle, description: t.listing.allProductsSubtitle };
}

export default async function ProductsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  return (
    <>
      <PageTitle title={t.listing.allProductsTitle} subtitle={t.listing.allProductsSubtitle} />
      <Suspense fallback={<ListingSkeleton />}><ProductListing locale={locale} t={t} basePath={`/${locale}/products`} params={parseListingParams(await searchParams)} /></Suspense>
    </>
  );
}
