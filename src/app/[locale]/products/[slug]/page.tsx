import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary, localized } from "@/lib/i18n";
import { getBusinessSettings, getProductBySlug } from "@/lib/data/catalog";
import { storageUrl } from "@/lib/supabase/public";
import { formatPKR } from "@/lib/utils";
import { Container } from "@/components/ui/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductGallery } from "@/components/products/ProductGallery";
import { ProductActions } from "@/components/products/ProductActions";

export const revalidate = 60;
export const dynamicParams = true;
/** Pages are generated on first visit, then cached (ISR) instead of rendering on every request. */
export function generateStaticParams() { return []; }
type Props = { params: Promise<{ locale: string; slug: string }> };
const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const { data: p } = await getProductBySlug(slug);
  if (!p) return {};
  const name = localized(locale, p.name_en, p.name_ur);
  const desc = localized(locale, p.description_en ?? "", p.description_ur) || `${name} (${p.sku})`;
  const img = storageUrl(p.images[0]?.storage_path);
  return {
    title: name, description: desc.slice(0, 160),
    alternates: { canonical: `/${locale}/products/${slug}`, languages: { en: `/en/products/${slug}`, ur: `/ur/products/${slug}` } },
    openGraph: { title: name, description: desc.slice(0, 160), images: img ? [img] : undefined, type: "website" },
  };
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const [{ data: p, error }, { data: settings }] = await Promise.all([getProductBySlug(slug), getBusinessSettings()]);
  if (error) throw new Error("Could not load product");
  if (!p) notFound();

  const t = getDictionary(locale);
  const d = t.detail;
  const name = localized(locale, p.name_en, p.name_ur);
  const description = localized(locale, p.description_en ?? "", p.description_ur);
  const inStock = p.quantity > 0;
  const url = `${site()}/${locale}/products/${p.slug}`;
  const images = p.images.map((i) => ({ url: storageUrl(i.storage_path), alt: i.alt_text })).filter((i): i is { url: string; alt: string | null } => Boolean(i.url));
  const specs = Object.entries(p.specifications);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name_en, sku: p.sku,
    description: p.description_en ?? undefined, image: images.map((i) => i.url),
    brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    mpn: p.part_numbers.find((x) => x.kind === "oem")?.part_number,
    offers: {
      "@type": "Offer", url, priceCurrency: "PKR", price: p.price_pkr,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: p.condition === "new" ? "https://schema.org/NewCondition" : p.condition === "used" ? "https://schema.org/UsedCondition" : "https://schema.org/RefurbishedCondition",
    },
  };

  const row = "flex justify-between gap-4 border-b border-line py-2.5 text-sm";
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs items={[
        { label: d.home, href: `/${locale}` }, { label: t.nav.products, href: `/${locale}/products` },
        ...(p.category ? [{ label: localized(locale, p.category.name, p.category.name_ur), href: `/${locale}/categories/${p.category.slug}` }] : []),
        { label: name },
      ]} />
      <Container className="page-in py-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <ProductGallery images={images} name={name} label={d.gallery} empty={t.product.noImage} />
          <div>
            {p.brand && <p className="text-sm font-semibold uppercase tracking-wide text-ink-2">{localized(locale, p.brand.name, p.brand.name_ur)}</p>}
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{name}</h1>
            <p className="mt-2 text-sm text-ink-2" dir="ltr">{d.sku}: <span className="font-semibold text-ink">{p.sku}</span></p>
            {p.part_numbers.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">{d.partNumbers}</p>
                <ul className="mt-1 flex flex-wrap gap-2" dir="ltr">
                  {p.part_numbers.map((pn) => <li key={pn.part_number} className="rounded-md border border-line bg-page px-2.5 py-1 text-sm transition hover:border-accent"><span className="font-semibold">{pn.part_number}</span> <span className="text-xs text-ink-2">{d.kinds[pn.kind]}</span></li>)}
                </ul>
              </div>
            )}
            <p className="mt-5 flex flex-wrap items-baseline gap-x-3 border-t-2 border-accent pt-4" dir="ltr"><span className="text-3xl font-extrabold">{formatPKR(p.price_pkr)}</span>{p.regular_price_pkr != null && <s className="text-lg text-ink-3">{formatPKR(p.regular_price_pkr)}</s>}</p>
            <p className={`mt-2 inline-block rounded px-2.5 py-1 text-sm font-semibold ${inStock ? "bg-ok-bg text-ok-fg" : "bg-warn-bg text-warn-fg"}`}>{inStock ? t.product.inStock : t.product.outOfStock}</p>
            <div className="mt-6">
              <ProductActions productId={p.id} name={name} sku={p.sku} url={url} whatsappNumber={settings?.whatsapp_number ?? null} maxQty={p.quantity}
                labels={{ addToCart: t.cart.addToCart, added: t.cart.added, viewCart: t.cart.viewCart, outOfStock: t.product.outOfStock, cartHref: `/${locale}/cart`, quantity: d.quantity, increase: d.increase, decrease: d.decrease, whatsappInquiry: d.whatsappInquiry, whatsappNote: d.whatsappNote, inquiryIntro: d.inquiryIntro, productLabel: d.productLabel, quantityLabel: d.quantityLabel, linkLabel: d.linkLabel }} />
            </div>
            <dl className="mt-8">
              <div className={row}><dt className="text-ink-2">{d.condition}</dt><dd className="font-medium">{t.product.conditions[p.condition]}</dd></div>
              {p.category && <div className={row}><dt className="text-ink-2">{d.category}</dt><dd className="font-medium">{localized(locale, p.category.name, p.category.name_ur)}</dd></div>}
            </dl>
          </div>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="mb-3 text-xl font-bold">{d.compatibility}</h2>
            {p.compatibility.length === 0 ? <p className="rounded-lg bg-page p-4 text-sm text-ink-2">{d.compatibilityEmpty}</p> : (
              <ul className="space-y-2">
                {p.compatibility.map((c, i) => (
                  <li key={i} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3 text-sm bg-white transition hover:border-accent hover:shadow-[var(--shadow-card)]">
                    <span><span className="font-semibold">{localized(locale, c.brand_name, c.brand_name_ur)} {localized(locale, c.model_name, c.model_name_ur)}</span>{c.notes && <span className="block text-ink-2">{c.notes}</span>}</span>
                    {(c.year_from || c.year_to) && <span className="shrink-0 text-ink-2" dir="ltr">{c.year_from ?? ""}–{c.year_to ?? ""}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="space-y-10">
            {description && <section><h2 className="mb-3 text-xl font-bold">{d.description}</h2><p className="whitespace-pre-line text-ink">{description}</p></section>}
            {specs.length > 0 && (
              <section>
                <h2 className="mb-3 text-xl font-bold">{d.specifications}</h2>
                <dl>{specs.map(([k, v]) => <div key={k} className={row}><dt className="text-ink-2">{k}</dt><dd className="font-medium">{String(v)}</dd></div>)}</dl>
              </section>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
