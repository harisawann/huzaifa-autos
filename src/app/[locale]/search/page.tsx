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
  return { title: getDictionary(locale).listing.searchTitle, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const p = parseListingParams(await searchParams);
  return (
    <>
      <PageTitle title={p.q ? `${t.listing.searchFor} “${p.q}”` : t.listing.searchTitle} subtitle={p.q ? undefined : t.listing.searchPrompt} />
      <Suspense fallback={<ListingSkeleton />}><ProductListing locale={locale} t={t} basePath={`/${locale}/search`} params={p} /></Suspense>
    </>
  );
}
