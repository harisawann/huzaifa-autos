import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n";
import { getBusinessSettings } from "@/lib/data/catalog";
import { whatsappUrl } from "@/lib/whatsapp";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { PageTitle } from "@/components/ui/Breadcrumbs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).pages.contactTitle, description: getDictionary(locale).pages.contactIntro } : {};
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const p = t.pages;
  const { data: s } = await getBusinessSettings();
  const wa = whatsappUrl(s?.whatsapp_number, t.whatsapp.generalMessage);
  const rows = [
    { icon: MapPin, label: p.address, value: s?.shop_address },
    { icon: Phone, label: p.phone, value: s?.phone, ltr: true },
    { icon: Mail, label: p.email, value: s?.email, ltr: true },
    { icon: Clock, label: p.hours, value: s?.opening_hours },
  ];
  return (
    <>
      <PageTitle title={p.contactTitle} subtitle={p.contactIntro} />
      <Container className="max-w-3xl py-10">
        <div className="grid gap-4 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label} className="flex gap-4 rounded-lg border border-line p-5 bg-white">
              <r.icon className="mt-1 size-6 shrink-0 text-warn-fg" aria-hidden />
              <div><p className="text-sm font-semibold text-ink-2">{r.label}</p><p className="mt-1 whitespace-pre-line font-medium" dir={r.value && r.ltr ? "ltr" : undefined}>{r.value || <span className="text-ink-2">{p.notSet}</span>}</p></div>
            </div>
          ))}
        </div>
        {wa && (
          <div className="mt-8">
            <ButtonLink href={wa} external variant="whatsapp" size="lg"><MessageCircle className="size-5" aria-hidden />{t.whatsapp.button}</ButtonLink>
            <p className="mt-2 text-sm text-ink-2">{t.whatsapp.note}</p>
          </div>
        )}
      </Container>
    </>
  );
}
