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
              {it.href ? <Link href={it.href} className="hover:underline">{it.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{it.label}</span>}
            </li>
          ))}
        </ol>
      </Container>
    </nav>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="bg-navy py-10 text-white">
      <Container>
        <div className="mb-3 h-1 w-10 bg-accent" aria-hidden />
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-white/70">{subtitle}</p>}
      </Container>
    </div>
  );
}
