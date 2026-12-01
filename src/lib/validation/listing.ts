import { z } from "zod";

export const SORTS = ["newest", "price_asc", "price_desc", "name"] as const;
export type Sort = (typeof SORTS)[number];

export type ListingParams = {
  q?: string; brand?: string; model?: string; category?: string;
  min?: number; max?: number; stock?: boolean; sort: Sort; page: number;
};

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const money = z.coerce.number().min(0).max(1_000_000_000);

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
/** Each value is checked on its own: a bad value is ignored instead of breaking the page. */
const pick = <T,>(schema: z.ZodType<T>, v: string | string[] | undefined): T | undefined => {
  const raw = first(v);
  if (raw === undefined || raw === "") return undefined;
  const r = schema.safeParse(raw);
  return r.success ? r.data : undefined;
};

export function parseListingParams(raw: Raw): ListingParams {
  return {
    q: pick(z.string().trim().min(1).max(100), raw.q),
    brand: pick(slug, raw.brand),
    model: pick(slug, raw.model),
    category: pick(slug, raw.category),
    min: pick(money, raw.min),
    max: pick(money, raw.max),
    stock: pick(z.literal("1"), raw.stock) === "1",
    sort: pick(z.enum(SORTS), raw.sort) ?? "newest",
    page: pick(z.coerce.number().int().min(1).max(1000), raw.page) ?? 1,
  };
}
