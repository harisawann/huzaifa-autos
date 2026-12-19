import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ImageOff } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import { storageUrl } from "@/lib/supabase/public";
import { formatPKR } from "@/lib/utils";
import type { ProductCardData } from "@/types/catalog";

export function ProductCard({ product, locale, t, priority = false }: { product: ProductCardData; locale: Locale; t: Dictionary; priority?: boolean }) {
  const img = storageUrl(product.image_path);
  const name = localized(locale, product.name_en, product.name_ur);
  const inStock = product.quantity > 0;
  const onSale = product.regular_price_pkr != null;
  return (
    <Link href={`/${locale}/products/${product.slug}`} className="card-premium card-3d group flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-page to-white">
        {img ? (
          <Image src={img} alt={product.image_alt ?? name} fill priority={priority} sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="zoom object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-3">
            <ImageOff className="size-9" aria-hidden />
            <span className="text-xs">{t.product.noImage}</span>
          </div>
        )}
        <span className={`absolute start-3 top-4 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${inStock ? "bg-ok-bg text-ok-fg" : "bg-warn-bg text-warn-fg"}`}>
          {inStock ? t.product.inStock : t.product.outOfStock}
        </span>
        {onSale && <span className="absolute end-3 top-4 rounded-full bg-navy px-2.5 py-0.5 text-xs font-bold text-accent shadow-sm">{t.product.sale}</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {product.brand_name && (
          <p className="text-xs font-bold uppercase tracking-wider text-ink-2">
            {localized(locale, product.brand_name, product.brand_name_ur)} · {t.product.conditions[product.condition]}
          </p>
        )}
        <h3 className="mt-1.5 line-clamp-2 text-[0.95rem] font-semibold leading-snug text-ink">{name}</h3>
        <p className="mt-1 text-xs text-ink-2" dir="ltr">{t.product.sku}: {product.sku}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <p className="flex flex-wrap items-baseline gap-x-2" dir="ltr">
            <span className="text-xl font-extrabold tracking-tight text-ink">{formatPKR(product.price_pkr)}</span>
            {onSale && <s className="text-sm text-ink-3">{formatPKR(product.regular_price_pkr!)}</s>}
          </p>
          <span className="card-cta inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-page text-ink" aria-hidden><ArrowRight className="size-4 rtl:rotate-180" /></span>
        </div>
      </div>
    </Link>
  );
}
