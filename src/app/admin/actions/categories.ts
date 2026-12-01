"use server";
import { z } from "zod";
import { done, fail, guardAction, type ActionState } from "@/lib/admin/auth";
import { dbMessage, fieldErrors, imagePathSchema, revalidateSite, slugSchema } from "@/lib/admin/helpers";

const schema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(1, "Required").max(100),
  name_ur: z.string().trim().max(100).optional(),
  slug: slugSchema,
  description: z.string().trim().max(500).optional(),
  sort_order: z.coerce.number().int().min(0).max(9999),
  is_active: z.boolean(),
  image_path: imagePathSchema.optional().or(z.literal("")),
});

export async function saveCategory(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const parsed = schema.safeParse({
    id: fd.get("id") ?? "", name: fd.get("name"), name_ur: fd.get("name_ur") ?? "", slug: fd.get("slug"), description: fd.get("description") ?? "",
    sort_order: fd.get("sort_order") ?? 0, is_active: fd.get("is_active") === "on", image_path: fd.get("image_path") ?? "",
  });
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error));
  const v = parsed.data;
  const row = { name: v.name, name_ur: v.name_ur || null, slug: v.slug, description: v.description || null, sort_order: v.sort_order, is_active: v.is_active, image_path: v.image_path || null };
  const res = v.id ? await g.supabase.from("categories").update(row).eq("id", v.id).select("id") : await g.supabase.from("categories").insert(row).select("id");
  if (res.error) { const m = dbMessage(res.error, "Category"); return fail(m.message, m.field ? { [m.field === "name" ? "slug" : m.field]: "Already used" } : undefined); }
  if (!res.data?.length) return fail("Category not found or you do not have permission.");
  revalidateSite();
  return done(v.id ? "Category updated." : "Category created.");
}

export async function deleteCategory(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guardAction("admin"); if (!g.ok) return fail(g.error);
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return fail("Invalid category.");
  const { error } = await g.supabase.from("categories").delete().eq("id", id.data);
  if (error) return fail(error.code === "23503" ? "This category still has products. Move or delete those products first." : dbMessage(error, "Category").message);
  revalidateSite();
  return done("Category deleted.");
}
