import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/** Connection test: GET /api/health/supabase. Never returns secrets. */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const configured = (v?: string) => Boolean(v && !v.startsWith("your-"));
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: configured(url),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: configured(anon),
    SUPABASE_SERVICE_ROLE_KEY: configured(service),
  };
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ ok: false, step: "env", env, message: "Supabase keys are not set in .env.local yet." }, { status: 503 });
  }

  try {
    const supabase = createClient(url!, anon!, { auth: { persistSession: false } });
    // A harmless request: ask Auth for its settings. Works before any tables exist.
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anon! } });
    if (!res.ok) {
      return NextResponse.json({ ok: false, step: "connect", env, status: res.status, message: "Supabase answered but rejected the request. Check the URL and anon key." }, { status: 502 });
    }
    void supabase;
    return NextResponse.json({ ok: true, env, message: "Connected to Supabase." });
  } catch (e) {
    return NextResponse.json({ ok: false, step: "connect", env, message: e instanceof Error ? e.message : "Could not reach Supabase." }, { status: 502 });
  }
}
