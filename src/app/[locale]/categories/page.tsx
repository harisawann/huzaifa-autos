import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getCategories } from "@/lib/data/catalog";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/SectionHeading";
import { PageTitle } from "@/components/ui/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.categoriesPage.title, description: t.categoriesPage.subtitle };
}

export default async function CategoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const cats = await getCategories();
  return (
    <>
      <PageTitle title={t.categoriesPage.title} subtitle={t.categoriesPage.subtitle} />
      <Container className="py-10">
        {cats.error ? <EmptyState>{t.sections.loadError}</EmptyState> : cats.data.length === 0 ? <EmptyState>{t.sections.emptyCategories}</EmptyState> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cats.data.map((c) => (
              <Link key={c.id} href={`/${locale}/categories/${c.slug}`} className="group flex h-full flex-col justify-between rounded-lg border border-line p-5 transition duration-200 hover:-translate-y-1 hover:border-accent hover:shadow-md bg-white">
                <span><span className="block font-semibold">{localized(locale, c.name, c.name_ur)}</span>{c.description && <span className="mt-1 block line-clamp-2 text-sm text-ink-2">{c.description}</span>}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">{t.sections.viewProducts}<ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden /></span>
              </Link>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
