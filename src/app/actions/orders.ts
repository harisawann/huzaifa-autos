"use server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cartItemsSchema, checkoutSchema, idempotencyKeySchema } from "@/lib/validation/checkout";

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; code: "VALIDATION"; fields: Partial<Record<"name" | "phone" | "city" | "address" | "notes", true>> }
  | { ok: false; code: "STOCK"; sku: string }
  | { ok: false; code: "UNAVAILABLE" | "EMPTY" | "SERVER" };

/**
 * Creates an order. The browser only sends WHO is ordering and WHICH products/quantities.
 * Prices and stock are verified inside the database function create_order (never trusted from the browser).
 */
export async function placeOrder(input: { customer: unknown; items: unknown; idempotencyKey: unknown; website?: unknown }): Promise<PlaceOrderResult> {
  // Honeypot: real visitors never fill this hidden field.
  if (typeof input.website === "string" && input.website.length > 0) return { ok: false, code: "SERVER" };

  const items = cartItemsSchema.safeParse(input.items);
  if (!items.success) return { ok: false, code: "EMPTY" };
  const key = idempotencyKeySchema.safeParse(input.idempotencyKey);
  if (!key.success) return { ok: false, code: "SERVER" };

  const customer = checkoutSchema.safeParse(input.customer);
  if (!customer.success) {
    const fields: Partial<Record<"name" | "phone" | "city" | "address" | "notes", true>> = {};
    for (const issue of customer.error.issues) fields[issue.message as keyof typeof fields] = true;
    return { ok: false, code: "VALIDATION", fields };
  }

  try {
    const { data, error } = await createAdminClient().rpc("create_order", {
      p_idempotency_key: key.data,
      p_name: customer.data.name, p_phone: customer.data.phone, p_city: customer.data.city,
      p_address: customer.data.address, p_notes: customer.data.notes || null,
      p_items: items.data.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    });
    if (error) {
      const msg = error.message ?? "";
      if (msg.includes("INSUFFICIENT_STOCK")) return { ok: false, code: "STOCK", sku: msg.split("INSUFFICIENT_STOCK:")[1]?.trim() ?? "" };
      if (msg.includes("PRODUCT_UNAVAILABLE")) return { ok: false, code: "UNAVAILABLE" };
      if (msg.includes("INVALID_CUSTOMER")) return { ok: false, code: "VALIDATION", fields: {} };
      console.error("[orders] create_order failed", msg);
      return { ok: false, code: "SERVER" };
    }
    const orderId = (data as { order_id?: string } | null)?.order_id;
    if (!orderId) return { ok: false, code: "SERVER" };
    return { ok: true, orderId };
  } catch (e) {
    console.error("[orders] unexpected", e instanceof Error ? e.message : e);
    return { ok: false, code: "SERVER" };
  }
}
