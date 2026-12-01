import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

/** Cookie-free anon client for public catalog reads (lets pages be cached). RLS still applies. */
export function createPublicClient() {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
}

export function storageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/product-images/${path}`;
}
