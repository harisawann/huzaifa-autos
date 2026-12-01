import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { Container } from "@/components/ui/Container";
import { PageTitle } from "@/components/ui/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).pages.aboutTitle, description: getDictionary(locale).pages.aboutIntro } : {};
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const p = getDictionary(locale).pages;
  return (
    <>
      <PageTitle title={p.aboutTitle} />
      <Container className="max-w-3xl py-10">
        <p className="text-lg">{p.aboutIntro}</p>
        <p className="mt-4 text-ink">{p.aboutBody}</p>
      </Container>
    </>
  );
}
