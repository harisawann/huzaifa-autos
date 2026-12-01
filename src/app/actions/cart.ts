"use server";
import { z } from "zod";
import { PRODUCT_CARD_SELECT, toCard } from "@/lib/data/catalog";
import { createPublicClient } from "@/lib/supabase/public";
import type { ProductCardData } from "@/types/catalog";

/** Current price/stock/name for the products in a cart. Products that are unpublished simply don't come back. */
export async function loadCartProducts(ids: unknown): Promise<{ ok: true; products: ProductCardData[] } | { ok: false }> {
  const parsed = z.array(z.string().uuid()).max(50).safeParse(ids);
  if (!parsed.success) return { ok: false };
  if (parsed.data.length === 0) return { ok: true, products: [] };
  try {
    const { data, error } = await createPublicClient().from("products").select(PRODUCT_CARD_SELECT).in("id", parsed.data);
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { ok: true, products: (data ?? []).map((r) => toCard(r as any)) };
  } catch (e) {
    console.error("[cart] load failed", e instanceof Error ? e.message : e);
    return { ok: false };
  }
}
