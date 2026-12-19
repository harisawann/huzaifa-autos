import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";

/** Cookie-free anon client for public catalog reads (lets pages be cached). RLS still applies. */
export function createPublicClient() {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    // A hung database request must fail quickly (and show the retry screen) instead of leaving the visitor waiting.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }) },
  });
}

export function storageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/product-images/${path}`;
}
