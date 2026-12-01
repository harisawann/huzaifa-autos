import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type AdminRole = "owner" | "admin" | "staff";
export type AdminContext = { userId: string; email: string; role: AdminRole; fullName: string | null };

/**
 * The ONE place that decides "is this visitor an administrator?".
 * Supabase verifies the session token with its server (getUser), then we look for the user's row in
 * admin_profiles (RLS lets a user read only their own row). Nobody can add themselves to that table.
 */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile, error } = await supabase.from("admin_profiles").select("role,full_name").eq("id", user.id).maybeSingle();
    if (error || !profile) return null;
    return { userId: user.id, email: user.email ?? "", role: profile.role as AdminRole, fullName: profile.full_name };
  } catch {
    return null;
  }
});

/** For pages: redirects to the login page when not allowed. "admin" = owner or admin; "staff" = any admin account. */
export async function requireAdminPage(min: "staff" | "admin" = "admin"): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) redirect("/admin/login");
  if (min === "admin" && ctx.role === "staff") redirect("/admin?denied=1");
  return ctx;
}

export type GuardResult = { ok: true; ctx: AdminContext; supabase: SupabaseClient } | { ok: false; error: string };

/**
 * For Server Actions (which are public HTTP endpoints!): every action must call this first.
 * Returns the logged-in admin's own Supabase client, so database Row Level Security is enforced a second time.
 */
export async function guardAction(min: "staff" | "admin" = "admin"): Promise<GuardResult> {
  const ctx = await getAdminContext();
  if (!ctx) return { ok: false, error: "Your session has expired. Please log in again." };
  if (min === "admin" && ctx.role === "staff") return { ok: false, error: "You do not have permission to do this." };
  return { ok: true, ctx, supabase: await createClient() };
}

export type ActionState = { ok: boolean; message?: string; fieldErrors?: Record<string, string>; id?: string } | null;
export const fail = (message: string, fieldErrors?: Record<string, string>): ActionState => ({ ok: false, message, fieldErrors });
export const done = (message: string, extra?: { id?: string }): ActionState => ({ ok: true, message, ...extra });
