"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { signIn } from "@/app/admin/actions/auth";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState(signIn, null);
  const input = "h-11 w-full rounded-md border border-ink-3 bg-white px-3 text-base";
  return (
    <form action={action} className="space-y-4">
      {(state?.message || notice) && <p role="alert" className="rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold text-ink">{state?.message ?? notice}</p>}
      <div><label htmlFor="email" className="mb-1 block text-sm font-semibold">Email</label><input id="email" name="email" type="email" autoComplete="username" required className={input} /></div>
      <div><label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required className={input} /></div>
      <button type="submit" disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-accent font-semibold text-ink transition btn-lift hover:brightness-95 disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}{pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
