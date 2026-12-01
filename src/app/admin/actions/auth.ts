"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, type ActionState } from "@/lib/admin/auth";

const schema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });
const GENERIC = "Incorrect email or password, or this account is not an administrator.";

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return fail("Please enter your email and password.");
  let supabase;
  try { supabase = await createClient(); } catch { return fail("The website is not connected to Supabase yet. Check your .env.local file."); }

  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return fail(GENERIC);

  // A valid Supabase account is NOT enough: it must also be an administrator.
  // The password was correct at this point, so it is safe to say which step failed (helps first-time setup).
  const { data: profile, error: profileError } = await supabase.from("admin_profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (profileError) {
    console.error("[admin login] admin_profiles lookup failed:", profileError.code, profileError.message);
    await supabase.auth.signOut();
    return fail(`Login worked, but the database could not check your admin role (${profileError.code ?? "error"}: ${profileError.message}). Make sure all SQL files (0001 to 0007) were run.`);
  }
  if (!profile) {
    await supabase.auth.signOut();
    return fail("Your login is correct, but this account is not an administrator yet. Add it to the admin_profiles table (see supabase/first_admin.sql).");
  }
  redirect("/admin");
}

export async function signOut() {
  try { await (await createClient()).auth.signOut(); } catch { /* already signed out */ }
  redirect("/admin/login");
}
