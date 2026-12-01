"use client";
import { useActionState, useRef } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/auth";
import { useActionToast } from "./Toast";

/** Delete (or other destructive) button that asks "Are you sure?" before running the server action. */
export function ConfirmAction({ action, fields, title, message, confirmLabel = "Delete", triggerLabel = "Delete", compact = false }: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  title: string; message: string; confirmLabel?: string; triggerLabel?: string; compact?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, formAction, pending] = useActionState(action, null);
  useActionToast(state);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()}
        className={`inline-flex items-center gap-1.5 rounded-md border border-warn-fg/50 bg-white font-semibold text-ink transition hover:bg-warn-bg ${compact ? "h-8 px-2 text-xs" : "h-10 px-3 text-sm"}`}>
        <Trash2 className="size-4 text-warn-fg" aria-hidden />{triggerLabel}
      </button>
      <dialog ref={ref} onClose={() => {}} className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl p-0 backdrop:bg-navy/60">
        <form action={formAction} className="p-6">
          {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="mt-2 text-sm text-ink-2">{message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className="h-10 rounded-md border border-ink-3 px-4 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-md bg-navy px-4 text-sm font-semibold text-white disabled:opacity-60">
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}{confirmLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
