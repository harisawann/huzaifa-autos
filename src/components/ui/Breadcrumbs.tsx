import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Container } from "./Container";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="border-b border-line bg-white">
      <Container>
        <ol className="flex flex-wrap items-center gap-1 py-3 text-sm text-ink-2">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />}
              {it.href ? <Link href={it.href} className="transition-colors hover:text-ink hover:underline decoration-accent decoration-2 underline-offset-4">{it.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{it.label}</span>}
            </li>
          ))}
        </ol>
      </Container>
    </nav>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="relative overflow-hidden bg-navy py-12 text-white">
      <div className="bg-grid-dark bg-glow pointer-events-none absolute inset-0" aria-hidden />
      <Container className="hero-in relative">
        <div className="mb-4 flex items-center gap-1.5" aria-hidden><span className="h-1 w-12 rounded-full bg-accent" /><span className="h-1 w-2 rounded-full bg-accent/50" /></div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-white/70">{subtitle}</p>}
      </Container>
      <div className="hazard absolute inset-x-0 bottom-0" aria-hidden />
    </div>
  );
}
