"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CircleCheck, TriangleAlert, X } from "lucide-react";
import type { ActionState } from "@/lib/admin/auth";

type T = { id: number; ok: boolean; text: string };
const Ctx = createContext<(ok: boolean, text: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((ok: boolean, text: string) => {
    const id = Date.now() + Math.random();
    setItems((c) => [...c, { id, ok, text }]);
    setTimeout(() => setItems((c) => c.filter((t) => t.id !== id)), ok ? 4000 : 8000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 end-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} role={t.ok ? "status" : "alert"} className={`pointer-events-auto flex items-start gap-2 rounded-lg border p-3 text-sm font-medium text-ink shadow-lg ${t.ok ? "border-ok-fg/30 bg-ok-bg" : "border-warn-fg/40 bg-warn-bg"}`}>
            {t.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-ok-fg" aria-hidden /> : <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warn-fg" aria-hidden />}
            <span className="flex-1">{t.text}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setItems((c) => c.filter((x) => x.id !== t.id))}><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

/** Shows a toast whenever a form action returns a new result. */
export function useActionToast(state: ActionState) {
  const toast = useToast();
  useEffect(() => { if (state?.message) toast(state.ok, state.message); }, [state, toast]);
}
