import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

/** Make the public website pick up admin changes right away (all languages). */
export function revalidateSite() {
  // Concrete paths (not the "/[locale]" pattern) so the refresh is reliable in dev and production.
  revalidatePath("/en", "layout");
  revalidatePath("/ur", "layout");
  revalidatePath("/sitemap.xml");
  revalidateTag("catalog"); // clears the shared catalog data cache (brands, categories, products, settings)
}

export const slugSchema = z.string().trim().min(1, "Required").max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase English letters, numbers and dashes only (example: brake-pads)");
export const imagePathSchema = z.string().trim().max(200).regex(/^(categories|brands|products)\/[A-Za-z0-9._\/-]+$/, "Invalid image").refine((v) => !v.includes(".."), "Invalid image");

/** Turns a Zod error into { fieldName: message }. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) { const k = String(i.path[0] ?? "form"); if (!out[k]) out[k] = i.message; }
  return out;
}

type PgError = { code?: string; message?: string } | null;
/** Friendly text for common database errors. */
export function dbMessage(e: PgError, what: string): { message: string; field?: string } {
  const m = e?.message ?? "";
  if (e?.code === "23505") {
    const field = m.includes("sku") ? "sku" : m.includes("slug") ? "slug" : m.includes("name") ? "name" : undefined;
    return { message: `${what}: that ${field ?? "value"} is already used. Please choose a different one.`, field };
  }
  if (e?.code === "23503") return { message: `${what} is still in use by other records. Remove or move those first.` };
  if (e?.code === "42501" || m.includes("row-level security") || m.includes("FORBIDDEN")) return { message: "You do not have permission to do this." };
  if (m.includes("check constraint") && m.includes("sale_price")) return { message: "Sale price must be lower than the regular price.", field: "sale_price_pkr" };
  console.error("[admin]", what, m);
  return { message: `Could not save. ${what} failed. Please try again.` };
}
