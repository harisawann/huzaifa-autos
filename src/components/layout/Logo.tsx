import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";

export function Logo({ locale, light = false }: { locale: Locale; light?: boolean }) {
  return (
    <Link href={`/${locale}`} className="inline-flex items-center gap-2.5" aria-label="Huzaifa Autos">
      <span className="grid size-9 place-items-center rounded bg-accent font-sans text-lg font-black text-navy" aria-hidden>H</span>
      <span className={`text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`} dir="ltr">
        HUZAIFA <span className="text-accent">AUTOS</span>
      </span>
    </Link>
  );
}
