"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { done, fail, guardAction, type ActionState } from "@/lib/admin/auth";
import { dbMessage, revalidateSite } from "@/lib/admin/helpers";

const uuid = z.string().uuid();

function rpcMessage(msg: string, fallback: string): string {
  if (msg.includes("INSUFFICIENT_STOCK")) return "Not enough stock to re-open this order.";
  if (msg.includes("INVALID_TRANSITION")) return "This status change is not allowed (for example, a delivered order cannot be cancelled).";
  if (msg.includes("INVALID_QUANTITY")) return "Stock must be a whole number from 0 to 1,000,000.";
  if (msg.includes("NOT_FOUND")) return "Record not found.";
  if (msg.includes("FORBIDDEN")) return "You do not have permission to do this.";
  console.error("[admin]", fallback, msg);
  return fallback;
}

export async function adjustStock(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("staff"); if (!g.ok) return fail(g.error);
  const id = uuid.safeParse(fd.get("id"));
  const qty = z.coerce.number().int().min(0).max(1_000_000).safeParse(fd.get("quantity"));
  const note = z.string().trim().max(200).safeParse(fd.get("note") ?? "");
  if (!id.success) return fail("Invalid product.");
  if (!qty.success) return fail("Stock must be a whole number from 0 to 1,000,000.");
  if (!note.success) return fail("Note is too long (200 characters max).");
  const { data, error } = await g.supabase.rpc("admin_adjust_stock", { p_product_id: id.data, p_new_quantity: qty.data, p_note: note.data || null });
  if (error) return fail(rpcMessage(error.message, "Could not update stock."));
  if (g.ctx.role !== "staff" && fd.get("threshold") !== null) {
    const th = z.coerce.number().int().min(0).max(1_000_000).safeParse(fd.get("threshold"));
    if (!th.success) return fail("Low-stock alert must be a whole number.");
    const r = await g.supabase.from("inventory").update({ low_stock_threshold: th.data }).eq("product_id", id.data);
    if (r.error) return fail(dbMessage(r.error, "Inventory").message);
  }
  revalidateSite(); revalidatePath("/admin/inventory"); revalidatePath("/admin");
  return done((data as { changed?: boolean } | null)?.changed === false ? "Saved. Stock was already that number." : "Stock updated.");
}

export async function setOrderStatus(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("staff"); if (!g.ok) return fail(g.error);
  const id = uuid.safeParse(fd.get("id"));
  const status = z.enum(["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"]).safeParse(fd.get("status"));
  const note = z.string().trim().max(500).safeParse(fd.get("note") ?? "");
  if (!id.success || !status.success) return fail("Invalid order or status.");
  if (!note.success) return fail("Note is too long (500 characters max).");
  const { data, error } = await g.supabase.rpc("admin_set_order_status", { p_order_id: id.data, p_status: status.data, p_note: note.data || null });
  if (error) return fail(rpcMessage(error.message, "Could not update the order status."));
  revalidatePath(`/admin/orders/${id.data}`); revalidatePath("/admin/orders"); revalidatePath("/admin"); revalidatePath("/admin/inventory"); revalidateSite();
  return done((data as { changed?: boolean } | null)?.changed === false ? "Order already had this status." : "Order status updated.");
}

export async function addOrderNote(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("staff"); if (!g.ok) return fail(g.error);
  const id = uuid.safeParse(fd.get("id"));
  const body = z.string().trim().min(1, "Write a note first.").max(2000, "Note is too long.").safeParse(fd.get("body"));
  if (!id.success) return fail("Invalid order.");
  if (!body.success) return fail(body.error.issues[0].message);
  const { error } = await g.supabase.from("order_notes").insert({ order_id: id.data, body: body.data, author_id: g.ctx.userId });
  if (error) return fail(dbMessage(error, "Note").message);
  revalidatePath(`/admin/orders/${id.data}`);
  return done("Note added.");
}

export async function savePaymentInfo(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("staff"); if (!g.ok) return fail(g.error);
  const id = uuid.safeParse(fd.get("id"));
  const info = z.string().trim().max(500, "Payment info is too long.").safeParse(fd.get("payment_info") ?? "");
  if (!id.success) return fail("Invalid order.");
  if (!info.success) return fail(info.error.issues[0].message);
  const { error } = await g.supabase.from("orders").update({ payment_info: info.data || null }).eq("id", id.data);
  if (error) return fail(dbMessage(error, "Payment info").message);
  revalidatePath(`/admin/orders/${id.data}`);
  return done("Payment info saved.");
}

const optUrl = z.string().trim().max(300).refine((v) => v === "" || /^https?:\/\/[^\s]+$/i.test(v), "Must start with http:// or https://");
const optText = (n: number) => z.string().trim().max(n);
const settingsSchema = z.object({
  business_name: z.string().trim().min(1, "Business name is required").max(120),
  city: optText(80), country: optText(80), shop_address: optText(300),
  phone: optText(40), email: z.string().trim().max(120).refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email"),
  whatsapp_number: z.string().trim().max(30).refine((v) => v === "" || /^\+?[0-9\s-]{10,16}$/.test(v), "Enter digits with country code, e.g. 923001234567"),
  opening_hours: optText(300), delivery_info: optText(1000), website_info: optText(1000),
  announcement_en: optText(200), announcement_ur: optText(200),
  social_facebook: optUrl, social_instagram: optUrl, social_youtube: optUrl, social_tiktok: optUrl,
});

export async function saveSettings(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const raw = Object.fromEntries(Array.from(settingsSchema.keyof().options, (k) => [k, String(fd.get(k) ?? "")]));
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return fail("Please fix the highlighted fields.", fe);
  }
  const v = parsed.data;
  const row = Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val === "" ? null : val]));
  row.business_name = v.business_name;
  row.whatsapp_number = v.whatsapp_number ? v.whatsapp_number.replace(/\D/g, "") : null;
  const { data, error } = await g.supabase.from("business_settings").update(row).eq("id", 1).select("id");
  if (error) return fail(dbMessage(error, "Settings").message);
  if (!data?.length) return fail("Settings could not be saved. Check that the database setup is complete.");
  revalidateSite(); revalidatePath("/admin/settings");
  return done("Business settings saved.");
}
