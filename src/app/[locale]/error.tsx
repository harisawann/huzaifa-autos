"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { isLocale, defaultLocale } from "@/lib/i18n/config";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const p = useParams<{ locale: string }>();
  const locale = p?.locale && isLocale(p.locale) ? p.locale : defaultLocale;
  const t = getDictionary(locale).errors;
  return (
    <Container className="py-24 text-center">
      <TriangleAlert className="mx-auto size-12 text-warn-fg" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">{t.title}</h1>
      <p className="mt-2 text-ink-2">{t.text}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset}>{t.retry}</Button>
        <Link href={`/${locale}`} className="inline-flex h-10 items-center rounded-md border border-ink-3 px-4 text-sm font-semibold">{t.home}</Link>
      </div>
    </Container>
  );
}
