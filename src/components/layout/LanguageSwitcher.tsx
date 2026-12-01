"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Languages } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";

function Inner({ locale, label, ariaLabel }: { locale: Locale; label: string; ariaLabel: string }) {
  const pathname = usePathname() ?? `/${locale}`;
  const search = useSearchParams().toString();
  const target: Locale = locale === "en" ? "ur" : "en";
  const path = pathname.replace(/^\/(en|ur)(?=\/|$)/, `/${target}`);
  return (
    <Link href={search ? `${path}?${search}` : path} hrefLang={target} lang={target} aria-label={ariaLabel}
      className="inline-flex h-10 items-center gap-1.5 rounded-md border border-white/40 px-3 text-sm font-semibold text-white transition hover:bg-white hover:text-navy active:scale-95">
      <Languages className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

/** Switches EN <-> UR while keeping the same page and search filters. */
export function LanguageSwitcher(props: { locale: Locale; label: string; ariaLabel: string }) {
  const target: Locale = props.locale === "en" ? "ur" : "en";
  return (
    <Suspense fallback={<Link href={`/${target}`} className="inline-flex h-10 items-center px-3 text-sm font-semibold text-white">{props.label}</Link>}>
      <Inner {...props} />
    </Suspense>
  );
}
