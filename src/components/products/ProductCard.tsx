import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { localized } from "@/lib/i18n";
import { storageUrl } from "@/lib/supabase/public";
import { formatPKR } from "@/lib/utils";
import type { ProductCardData } from "@/types/catalog";

export function ProductCard({ product, locale, t }: { product: ProductCardData; locale: Locale; t: Dictionary }) {
  const img = storageUrl(product.image_path);
  const name = localized(locale, product.name_en, product.name_ur);
  const inStock = product.quantity > 0;
  return (
    <Link
      href={`/${locale}/products/${product.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-white transition duration-200 hover:-translate-y-1 hover:border-ink-3 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] bg-page">
        {img ? (
          <Image src={img} alt={product.image_alt ?? name} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw"
            className="object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-2">
            <ImageOff className="size-8" aria-hidden />
            <span className="text-xs">{t.product.noImage}</span>
          </div>
        )}
        <span className={`absolute start-3 top-3 rounded px-2 py-0.5 text-xs font-semibold ${inStock ? "bg-ok-bg text-ok-fg" : "bg-warn-bg text-warn-fg"}`}>
          {inStock ? t.product.inStock : t.product.outOfStock}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {product.brand_name && (
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-2">
            {localized(locale, product.brand_name, product.brand_name_ur)} · {t.product.conditions[product.condition]}
          </p>
        )}
        <h3 className="mt-1 line-clamp-2 font-semibold group-hover:underline decoration-accent decoration-2 underline-offset-4">{name}</h3>
        <p className="mt-1 text-xs text-ink-2" dir="ltr">{t.product.sku}: {product.sku}</p>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3" dir="ltr"><span className="text-lg font-bold">{formatPKR(product.price_pkr)}</span>{product.regular_price_pkr != null && <s className="text-sm text-ink-3">{formatPKR(product.regular_price_pkr)}</s>}</p>
      </div>
    </Link>
  );
}
