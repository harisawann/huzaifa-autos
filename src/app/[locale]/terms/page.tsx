import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { Container } from "@/components/ui/Container";
import { PageTitle } from "@/components/ui/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).pages.termsTitle } : {};
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const p = getDictionary(locale).pages;
  return (
    <>
      <PageTitle title={p.termsTitle} />
      <Container className="max-w-3xl py-10">
        <p className="mb-8 rounded bg-page p-4 text-sm text-ink-2">{p.legalNotice}</p>
        <div className="space-y-6">
          {p.terms.map((s) => (<section key={s.title}><h2 className="text-lg font-bold">{s.title}</h2><p className="mt-1 text-ink">{s.text}</p></section>))}
        </div>
      </Container>
    </>
  );
}
