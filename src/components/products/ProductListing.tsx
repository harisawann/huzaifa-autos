import { SearchX, SlidersHorizontal } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import { PAGE_SIZE, getBrands, getBusinessSettings, getCategories, getVehicleModels, searchProducts } from "@/lib/data/catalog";
import type { ListingParams } from "@/lib/validation/listing";
import { whatsappUrl } from "@/lib/whatsapp";
import { Container } from "@/components/ui/Container";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "./ProductCard";

type Props = {
  locale: Locale; t: Dictionary;
  basePath: string;                       // e.g. /en/products
  params: ListingParams;
  fixed?: { brand?: string; category?: string }; // pre-set by the page (brand/category pages)
};

function qs(params: ListingParams, overrides: Partial<Record<string, string | undefined>> = {}) {
  const sp = new URLSearchParams();
  const base: Record<string, string | undefined> = {
    q: params.q, brand: params.brand, model: params.model, category: params.category,
    min: params.min?.toString(), max: params.max?.toString(), stock: params.stock ? "1" : undefined,
    sort: params.sort === "newest" ? undefined : params.sort, page: params.page > 1 ? String(params.page) : undefined,
    ...overrides,
  };
  for (const [k, v] of Object.entries(base)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : "";
}

const field = "h-10 w-full rounded-md border border-ink-3 bg-white px-3 text-sm hover:border-ink-2";
const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-2";

export async function ProductListing({ locale, t, basePath, params, fixed }: Props) {
  const effective: ListingParams = { ...params, brand: fixed?.brand ?? params.brand, category: fixed?.category ?? params.category };
  const [result, brands, categories, models, settings] = await Promise.all([
    searchProducts(effective), getBrands(), getCategories(), getVehicleModels(), getBusinessSettings(),
  ]);
  const { items, total } = result.data;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const L = t.listing;
  const visibleModels = effective.brand ? models.data.filter((m) => m.brand_slug === effective.brand) : models.data;
  const wa = whatsappUrl(settings.data?.whatsapp_number, t.whatsapp.generalMessage);

  return (
    <Container className="py-8">
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <details className="group h-fit rounded-xl border border-line bg-white shadow-sm lg:sticky lg:top-24 lg:!block lg:border-0 lg:shadow-none" open>
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 p-4 font-semibold lg:hidden">
            <SlidersHorizontal className="size-4" aria-hidden />{L.filters}
          </summary>
          <form action={basePath} method="get" className="space-y-4 p-4 pt-0 lg:rounded-xl lg:border lg:border-line lg:bg-white lg:p-5 lg:shadow-sm bg-white">
            <div>
              <label className={label} htmlFor="f-q">{t.hero.searchLabel}</label>
              <input id="f-q" name="q" type="search" defaultValue={params.q} placeholder={t.hero.searchPlaceholder} className={field} maxLength={100} />
            </div>
            {!fixed?.brand && (
              <div>
                <label className={label} htmlFor="f-brand">{L.brand}</label>
                <select id="f-brand" name="brand" defaultValue={params.brand ?? ""} className={field}>
                  <option value="">{L.allBrands}</option>
                  {brands.data.map((b) => <option key={b.id} value={b.slug}>{localized(locale, b.name, b.name_ur)}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className={label} htmlFor="f-model">{L.model}</label>
              <select id="f-model" name="model" defaultValue={params.model ?? ""} className={field}>
                <option value="">{L.allModels}</option>
                {visibleModels.map((m) => <option key={m.id} value={m.slug}>{m.brand_name} {localized(locale, m.name, m.name_ur)}</option>)}
              </select>
            </div>
            {!fixed?.category && (
              <div>
                <label className={label} htmlFor="f-cat">{L.category}</label>
                <select id="f-cat" name="category" defaultValue={params.category ?? ""} className={field}>
                  <option value="">{L.allCategories}</option>
                  {categories.data.map((c) => <option key={c.id} value={c.slug}>{localized(locale, c.name, c.name_ur)}</option>)}
                </select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2" dir="ltr">
              <div><label className={label} htmlFor="f-min">{L.minPrice}</label><input id="f-min" name="min" type="number" min={0} inputMode="numeric" defaultValue={params.min} className={field} /></div>
              <div><label className={label} htmlFor="f-max">{L.maxPrice}</label><input id="f-max" name="max" type="number" min={0} inputMode="numeric" defaultValue={params.max} className={field} /></div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="stock" value="1" defaultChecked={params.stock} className="size-4 accent-navy" />{L.inStockOnly}
            </label>
            <div>
              <label className={label} htmlFor="f-sort">{L.sortBy}</label>
              <select id="f-sort" name="sort" defaultValue={params.sort} className={field}>
                <option value="newest">{L.sortNewest}</option>
                <option value="price_asc">{L.sortPriceAsc}</option>
                <option value="price_desc">{L.sortPriceDesc}</option>
                <option value="name">{L.sortName}</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">{L.apply}</Button>
              <ButtonLink href={basePath} variant="outline">{L.reset}</ButtonLink>
            </div>
          </form>
        </details>

        <div>
          {result.error ? (
            <ErrorState retryLabel={t.errors.retry}>{t.sections.loadError}</ErrorState>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ink-3 bg-white px-6 py-14 text-center">
              <SearchX className="mx-auto size-10 text-ink-2" aria-hidden />
              <h2 className="mt-3 text-lg font-bold">{L.noResultsTitle}</h2>
              <p className="mx-auto mt-1 max-w-md text-ink-2">{L.noResultsText}</p>
              {wa && <ButtonLink href={wa} external variant="whatsapp" className="mt-5">{t.whatsapp.button}</ButtonLink>}
            </div>
          ) : (
            <>
              <p className="mb-4 text-sm text-ink-2" aria-live="polite"><span dir="ltr" className="font-semibold text-ink">{total}</span> {L.resultsSuffix}</p>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.06} className="h-full"><ProductCard product={p} locale={locale} t={t} priority={i < 3} /></Reveal>)}
              </div>
              {pages > 1 && (
                <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-4">
                  {params.page > 1 ? <ButtonLink href={`${basePath}${qs(effective, { page: params.page - 1 > 1 ? String(params.page - 1) : undefined })}`} variant="outline">{L.previous}</ButtonLink> : <span />}
                  <span className="text-sm text-ink-2">{L.page} <span dir="ltr">{params.page}</span> {L.of} <span dir="ltr">{pages}</span></span>
                  {params.page < pages ? <ButtonLink href={`${basePath}${qs(effective, { page: String(params.page + 1) })}`} variant="outline">{L.next}</ButtonLink> : <span />}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </Container>
  );
}

