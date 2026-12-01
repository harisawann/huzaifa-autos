"use server";
import { z } from "zod";
import { done, fail, guardAction, type ActionState } from "@/lib/admin/auth";
import { dbMessage, fieldErrors, revalidateSite, slugSchema } from "@/lib/admin/helpers";

const brandSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(1, "Required").max(100), name_ur: z.string().trim().max(100).optional(),
  slug: slugSchema, sort_order: z.coerce.number().int().min(0).max(9999), is_active: z.boolean(),
});
export async function saveBrand(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const parsed = brandSchema.safeParse({ id: fd.get("id") ?? "", name: fd.get("name"), name_ur: fd.get("name_ur") ?? "", slug: fd.get("slug"), sort_order: fd.get("sort_order") ?? 0, is_active: fd.get("is_active") === "on" });
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { name: v.name, name_ur: v.name_ur || null, slug: v.slug, sort_order: v.sort_order, is_active: v.is_active };
  const res = v.id ? await g.supabase.from("brands").update(row).eq("id", v.id).select("id") : await g.supabase.from("brands").insert(row).select("id");
  if (res.error) { const m = dbMessage(res.error, "Brand"); return fail(m.message, m.field ? { slug: "Already used" } : undefined); }
  if (!res.data?.length) return fail("Brand not found or you do not have permission.");
  revalidateSite();
  return done(v.id ? "Brand updated." : "Brand added.");
}
export async function deleteBrand(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid brand.");
  const { error } = await g.supabase.from("brands").delete().eq("id", id.data);
  if (error) return fail(error.code === "23503" ? "This brand still has vehicle models or products. Remove those first." : dbMessage(error, "Brand").message);
  revalidateSite();
  return done("Brand deleted.");
}

const modelSchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  brand_id: z.string().uuid("Choose a brand"), name: z.string().trim().min(1, "Required").max(100), name_ur: z.string().trim().max(100).optional(),
  slug: slugSchema, year_from: z.coerce.number().int().min(1950).max(2100).optional().or(z.literal("")), year_to: z.coerce.number().int().min(1950).max(2100).optional().or(z.literal("")),
  is_active: z.boolean(),
}).refine((v) => !v.year_from || !v.year_to || Number(v.year_to) >= Number(v.year_from), { message: "End year must be after start year", path: ["year_to"] });
export async function saveModel(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const parsed = modelSchema.safeParse({ id: fd.get("id") ?? "", brand_id: fd.get("brand_id"), name: fd.get("name"), name_ur: fd.get("name_ur") ?? "", slug: fd.get("slug"), year_from: fd.get("year_from") ?? "", year_to: fd.get("year_to") ?? "", is_active: fd.get("is_active") === "on" });
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { brand_id: v.brand_id, name: v.name, name_ur: v.name_ur || null, slug: v.slug, year_from: v.year_from === "" ? null : Number(v.year_from), year_to: v.year_to === "" ? null : Number(v.year_to), is_active: v.is_active };
  const res = v.id ? await g.supabase.from("vehicle_models").update(row).eq("id", v.id).select("id") : await g.supabase.from("vehicle_models").insert(row).select("id");
  if (res.error) { const m = dbMessage(res.error, "Vehicle model"); return fail(res.error.code === "23505" ? "This brand already has a model with that web address (slug)." : m.message, res.error.code === "23505" ? { slug: "Already used for this brand" } : undefined); }
  if (!res.data?.length) return fail("Model not found or you do not have permission.");
  revalidateSite();
  return done(v.id ? "Vehicle model updated." : "Vehicle model added.");
}
export async function deleteModel(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id")); if (!id.success) return fail("Invalid model.");
  const { error } = await g.supabase.from("vehicle_models").delete().eq("id", id.data);
  if (error) return fail(dbMessage(error, "Vehicle model").message);
  revalidateSite();
  return done("Vehicle model deleted. Its compatibility links were removed.");
}
