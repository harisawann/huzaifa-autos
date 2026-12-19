import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import dns from "node:dns/promises";
import net from "node:net";
import tls from "node:tls";

export const dynamic = "force-dynamic";

/** Time DNS, TCP connect and TLS handshake to the Supabase host separately (pure network cost, no database work). */
async function networkBreakdown(host: string) {
  const t0 = Date.now();
  const { address } = await dns.lookup(host);
  const dnsMs = Date.now() - t0;
  const t1 = Date.now();
  const socket = await new Promise<net.Socket>((resolve, reject) => {
    const sk = net.connect({ host: address, port: 443, timeout: 8000 }, () => resolve(sk));
    sk.on("error", reject); sk.on("timeout", () => reject(new Error("TCP connect timed out")));
  });
  const tcpMs = Date.now() - t1;
  const t2 = Date.now();
  await new Promise<void>((resolve, reject) => {
    const ts = tls.connect({ socket, servername: host }, () => { ts.end(); resolve(); });
    ts.on("error", reject);
  });
  const tlsMs = Date.now() - t2;
  socket.destroy();
  return { dnsMs, tcpConnectMs: tcpMs, tlsHandshakeMs: tlsMs };
}

/**
 * Connection test: GET /api/health/supabase. Never returns secrets.
 * Add ?diag=1 for a detailed latency breakdown (network vs database, cold vs warm connection).
 */
export async function GET(request: Request) {
  const diag = new URL(request.url).searchParams.get("diag") === "1";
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
    let diagnostics: unknown;
    if (diag) {
      const host = new URL(url!).hostname;
      const net_ = await networkBreakdown(host).catch((e) => ({ error: String(e) }));
      // Same query five times in a row: run 1 pays for connection setup, runs 2-5 reuse the connection.
      const runs: number[] = [];
      let headers: Record<string, string | null> = {};
      for (let i = 0; i < 5; i++) {
        const t = Date.now();
        const r = await fetch(`${url}/rest/v1/brands?select=id&limit=1`, { headers: { apikey: anon!, Authorization: `Bearer ${anon}` }, signal: AbortSignal.timeout(10000) });
        await r.arrayBuffer();
        runs.push(Date.now() - t);
        if (i === 4) {
          const h = (n: string) => r.headers.get(n);
          headers = { "x-envoy-upstream-service-time": h("x-envoy-upstream-service-time"), "cf-ray": h("cf-ray"), "sb-gateway-version": h("sb-gateway-version"), "x-sb-gateway-region": h("x-sb-gateway-region"), server: h("server"), via: h("via") };
        }
      }
      diagnostics = {
        supabaseHost: host,
        network: net_,
        sameQueryFiveTimesMs: runs,
        responseHeaders: headers,
        reading: "network = dns + tcp + tls. If run 1 is much slower than runs 2-5 the cost is connection setup. If runs 2-5 are all still high, each round trip is slow (distance). x-envoy-upstream-service-time is the database's own time in ms.",
      };
    }
    return NextResponse.json({
      ok: true, env, message: "Connected to Supabase.", diagnostics,
      timing: { serverRegion: process.env.VERCEL_REGION ?? "local", authRoundTripMs: authMs, catalogQueryMs: queryMs, catalogQueryOk: !qErr,
        hint: queryMs > 400 ? "Slow: put the Vercel Function Region close to your Supabase region (Vercel > Settings > Functions)." : "Database speed is fine." },
    });
  } catch (e) {
    return NextResponse.json({ ok: false, step: "connect", env, message: e instanceof Error ? e.message : "Could not reach Supabase." }, { status: 502 });
  }
}