import { z } from "zod";

/** Shared by the checkout form (instant feedback) and the server action (the real check). */
export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "name").max(100, "name"),
  phone: z.string().trim().refine((v) => /^[+0-9][0-9\s\-()]{6,19}$/.test(v) && v.replace(/\D/g, "").length >= 7 && v.replace(/\D/g, "").length <= 15, "phone"),
  city: z.string().trim().min(2, "city").max(80, "city"),
  address: z.string().trim().min(5, "address").max(500, "address"),
  notes: z.string().trim().max(1000, "notes").optional().or(z.literal("")),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const cartItemsSchema = z.array(z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(1000),
})).min(1).max(50);
export type CartItem = z.infer<typeof cartItemsSchema>[number];

export const idempotencyKeySchema = z.string().min(8).max(100).regex(/^[A-Za-z0-9_-]+$/);
