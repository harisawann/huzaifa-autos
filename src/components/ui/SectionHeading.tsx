import Link from "next/link";
import { ArrowRight, PackageOpen } from "lucide-react";
import { Reveal } from "./Reveal";
import { RetryButton } from "./RetryButton";

export function SectionHeading({ title, subtitle, href, linkLabel, eyebrow, light = false }: { title: string; subtitle?: string; href?: string; linkLabel?: string; eyebrow?: string; light?: boolean }) {
  return (
    <Reveal className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-warn-fg">{eyebrow}</p>}
        <h2 className={`text-2xl font-extrabold tracking-tight sm:text-3xl ${light ? "text-white" : "text-ink"}`}>{title}</h2>
        <div className="mt-3 flex items-center gap-1.5" aria-hidden><span className="h-1 w-12 rounded-full bg-accent" /><span className="h-1 w-2 rounded-full bg-accent/50" /><span className="h-1 w-1 rounded-full bg-accent/30" /></div>
        {subtitle && <p className={`mt-3 max-w-2xl ${light ? "text-white/75" : "text-ink-2"}`}>{subtitle}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm transition hover:border-accent hover:bg-accent-soft">
          {linkLabel}
          <ArrowRight className="size-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
        </Link>
      )}
    </Reveal>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-ink-3 bg-white px-6 py-12 text-center text-ink-2">
      <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-warn-fg"><PackageOpen className="size-6" aria-hidden /></span>
      <p>{children}</p>
    </div>
  );
}

/** A real error state: says what failed and offers a retry (it re-requests the page; it never fakes success). */
export function ErrorState({ children, retryLabel }: { children: React.ReactNode; retryLabel: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-xl border border-warn-fg/30 bg-warn-bg/50 px-6 py-10 text-center">
      <p className="font-medium text-ink">{children}</p>
      <RetryButton label={retryLabel} />
    </div>
  );
}
