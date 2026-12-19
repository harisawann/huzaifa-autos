import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { getBrands, getBusinessSettings, getCategories, getFeaturedProducts } from "@/lib/data/catalog";
import { Hero } from "@/components/home/Hero";
import { BrandsSection, CategoriesSection, FeaturedSection, ShopSection, WhatsAppSection, WhySection } from "@/components/home/Sections";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [brands, categories, featured, settings] = await Promise.all([
    getBrands(), getCategories(), getFeaturedProducts(8), getBusinessSettings(),
  ]);
  // If the database is unreachable for every section, show the retry page instead of caching a page full of errors.
  if (brands.error && categories.error && featured.error) throw new Error("Homepage data unavailable");
  return (
    <>
      <Hero locale={locale} t={t.hero} />
      <BrandsSection locale={locale} t={t} brands={brands.data} error={brands.error} />
      <CategoriesSection locale={locale} t={t} categories={categories.data} error={categories.error} />
      <FeaturedSection locale={locale} t={t} products={featured.data} error={featured.error} />
      <WhySection t={t} />
      <ShopSection t={t} settings={settings.data} />
      <WhatsAppSection t={t} settings={settings.data} />
      {/* Customer reviews: intentionally not shown. We only display genuine reviews once a reviews feature exists. */}
    </>
  );
}
