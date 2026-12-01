"use client";
import { useActionState } from "react";
import { togglePublish } from "@/app/admin/actions/products";
import { useActionToast } from "./Toast";

export function PublishToggle({ id, published }: { id: string; published: boolean }) {
  const [state, action, pending] = useActionState(togglePublish, null);
  useActionToast(state);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="publish" value={published ? "0" : "1"} />
      <button type="submit" disabled={pending} aria-label={published ? "Unpublish product" : "Publish product"}
        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition disabled:opacity-60 ${published ? "bg-ok-bg text-ok-fg" : "border border-line bg-page text-ink-2"}`}>
        {pending ? "…" : published ? "Published" : "Draft"}
      </button>
    </form>
  );
}
