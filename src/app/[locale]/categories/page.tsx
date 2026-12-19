import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Settings } from "lucide-react";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getCategories } from "@/lib/data/catalog";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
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
  // Throw (instead of rendering an error inside the page) so a failed load is never cached; the error screen has a Retry button.
  if (cats.error) throw new Error("Could not load categories");
  return (
    <>
      <PageTitle title={t.categoriesPage.title} subtitle={t.categoriesPage.subtitle} />
      <Container className="py-10">
        {cats.data.length === 0 ? <EmptyState>{t.sections.emptyCategories}</EmptyState> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cats.data.map((c, i) => (
              <Reveal key={c.id} delay={Math.min(i, 7) * 0.05} className="h-full">
              <Link href={`/${locale}/categories/${c.slug}`} className="card-premium group flex h-full flex-col justify-between p-5">
                <span className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-warn-fg"><Settings className="size-5" aria-hidden /></span><span><span className="block font-bold leading-snug">{localized(locale, c.name, c.name_ur)}</span>{c.description && <span className="mt-1 block line-clamp-2 text-sm text-ink-2">{c.description}</span>}</span></span>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 transition-colors group-hover:text-ink">{t.sections.viewProducts}<ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden /></span>
              </Link>
              </Reveal>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
