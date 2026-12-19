import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getAdminContext } from "@/lib/admin/auth";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin login" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getAdminContext()) redirect("/admin");
  const { error } = await searchParams;
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith("your-"));
  return (
    <main className="bg-grid-dark relative grid min-h-screen place-items-center overflow-hidden bg-navy px-4">
      <div className="bg-glow pointer-events-none absolute inset-0" aria-hidden />
      <div className="hero-in relative w-full max-w-sm rounded-2xl border-t-4 border-accent bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded bg-accent text-lg font-black text-navy">H</span>
          <div><p className="font-extrabold leading-tight">HUZAIFA AUTOS</p><p className="text-sm text-ink-2">Admin panel</p></div>
        </div>
        <h1 className="mt-6 flex items-center gap-2 text-xl font-bold"><ShieldCheck className="size-5 text-ok-fg" aria-hidden />Administrator login</h1>
        <div className="mt-5">
          {configured ? <LoginForm notice={error === "unauthorized" ? "This account is not an administrator." : undefined} />
            : <p className="rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm text-ink">Supabase is not configured yet. Fill in <code>.env.local</code> and restart the server.</p>}
        </div>
        <p className="mt-6 text-xs text-ink-2">Accounts are created by the shop owner in Supabase. There is no public sign-up.</p>
      </div>
    </main>
  );
}
