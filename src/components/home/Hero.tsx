
import { Search } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { Container } from "@/components/ui/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { HeroTruck } from "./HeroTruck";
import { HeroSlider } from "./HeroSlider";
import { HERO_IMAGES, HERO_INTERVAL_MS } from "@/lib/hero-images";

export function Hero({ locale, t }: { locale: Locale; t: Dictionary["hero"] }) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <div
        className="bg-grid-dark bg-glow pointer-events-none absolute inset-0"
        aria-hidden
      />

      <Container className="relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-14 lg:py-24">
        <div className="hero-in">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-accent">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            Hino · Isuzu · Nissan Diesel
          </span>

          <h1 className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-4xl lg:text-5xl">
            {t.title}
          </h1>

          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">
            {t.subtitle}
          </p>

          <form
            action={`/${locale}/search`}
            role="search"
            className="mt-8 flex max-w-xl flex-col gap-2 rounded-xl bg-white/[0.07] p-2 ring-1 ring-white/15 backdrop-blur-sm sm:flex-row"
          >
            <label htmlFor="hero-search" className="sr-only">
              {t.searchLabel}
            </label>

            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-2"
                aria-hidden
              />

              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder={t.searchPlaceholder}
                autoComplete="off"
                className="h-12 w-full rounded-lg border-0 bg-white ps-10 pe-3 text-base text-ink placeholder:text-ink-2"
              />
            </div>

            <Button type="submit" variant="accent" size="lg">
              {t.searchButton}
            </Button>
          </form>

          <div className="mt-5">
            <ButtonLink href="#brands" variant="outlineLight">
              {t.browseBrands}
            </ButtonLink>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl animate-[fade-up_0.8s_0.15s_cubic-bezier(0.22,1,0.36,1)_both]">
          <div className="relative">
            <div
              className="absolute -inset-3 rounded-[1.25rem] bg-gradient-to-br from-accent/40 via-transparent to-white/10 blur-xl"
              aria-hidden
            />

            <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/20 shadow-2xl shadow-black/30">
              {HERO_IMAGES.length > 0 ? (
                <HeroSlider
                  images={HERO_IMAGES.map((x) => ({
                    src: `/hero/${x.file}`,
                    alt: x.alt,
                  }))}
                  interval={HERO_INTERVAL_MS}
                />
              ) : (
                <HeroTruck alt={t.imageAlt} />
              )}
            </div>
          </div>
        </div>
      </Container>

      <div className="hazard" aria-hidden />
    </section>
  );
}
