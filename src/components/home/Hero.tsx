import { Search } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { Container } from "@/components/ui/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { HeroTruck } from "./HeroTruck";

export function Hero({ locale, t }: { locale: Locale; t: Dictionary["hero"] }) {
  return (
    <section className="bg-navy text-white">
      <Container className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{t.title}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">{t.subtitle}</p>
          <form action={`/${locale}/search`} role="search" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="hero-search" className="sr-only">{t.searchLabel}</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
              <input id="hero-search" name="q" type="search" placeholder={t.searchPlaceholder} autoComplete="off"
                className="h-12 w-full rounded-md border-0 bg-white ps-10 pe-3 text-base text-ink placeholder:text-ink-2" />
            </div>
            <Button type="submit" variant="accent" size="lg">{t.searchButton}</Button>
          </form>
          <div className="mt-5">
            <ButtonLink href="#brands" variant="outlineLight">{t.browseBrands}</ButtonLink>
          </div>
        </div>
        <div className="mx-auto w-full max-w-xl"><HeroTruck alt={t.imageAlt} /></div>
      </Container>
    </section>
  );
}
