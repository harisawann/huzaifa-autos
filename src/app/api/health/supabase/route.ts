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
    const t0 = Date.now();
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anon! }, signal: AbortSignal.timeout(10000) });
    const authMs = Date.now() - t0;
    if (!res.ok) {
      return NextResponse.json({ ok: false, step: "connect", env, status: res.status, message: "Supabase answered but rejected the request. Check the URL and anon key." }, { status: 502 });
    }
    // Speed check: how long does one real catalog query take from THIS server? (shows the Vercel-region vs Supabase-region delay)
    const t1 = Date.now();
    const { error: qErr } = await supabase.from("brands").select("id").limit(1);
    const queryMs = Date.now() - t1;
    return NextResponse.json({
      ok: true, env, message: "Connected to Supabase.",
      timing: { serverRegion: process.env.VERCEL_REGION ?? "local", authRoundTripMs: authMs, catalogQueryMs: queryMs, catalogQueryOk: !qErr,
        hint: queryMs > 400 ? "Slow: put the Vercel Function Region close to your Supabase region (Vercel > Settings > Functions)." : "Database speed is fine." },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, step: "connect", env, message: e instanceof Error ? e.message : "Could not reach Supabase." }, { status: 502 });
  }
}
