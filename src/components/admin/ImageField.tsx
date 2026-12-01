"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { storageUrl } from "@/lib/supabase/public";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX = 5 * 1024 * 1024;

export function validateImage(file: File): string | null {
  if (!TYPES.includes(file.type)) return "Only JPG, PNG or WebP images are allowed.";
  if (file.size > MAX) return "Each image must be smaller than 5 MB.";
  return null;
}
export async function uploadToStorage(file: File, folder: string): Promise<string> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("product-images").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

/** Single image picker (category/brand). Uploads right away with the admin's own login; stores the path in a hidden field. */
export function ImageField({ name, folder, initialPath, label }: { name: string; folder: string; initialPath?: string | null; label: string }) {
  const id = useId();
  const [path, setPath] = useState<string | null>(initialPath ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = storageUrl(path);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const bad = validateImage(file);
    if (bad) { setError(bad); return; }
    setError(null); setBusy(true);
    try { setPath(await uploadToStorage(file, folder)); } catch (err) { setError(err instanceof Error ? err.message : "Upload failed."); }
    setBusy(false);
  }
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-2">{label}</span>
      <input type="hidden" name={name} value={path ?? ""} />
      <div className="flex items-center gap-3">
        <div className="relative grid size-20 place-items-center overflow-hidden rounded-md border border-line bg-page">
          {url ? <Image src={url} alt="" fill sizes="80px" className="object-cover" /> : <ImagePlus className="size-6 text-ink-3" aria-hidden />}
          {busy && <div className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="size-5 animate-spin" aria-hidden /></div>}
        </div>
        <div className="space-y-1">
          <label htmlFor={id} className="inline-flex h-9 cursor-pointer items-center rounded-md border border-ink-3 bg-white px-3 text-sm font-semibold hover:border-ink">Choose image</label>
          <input id={id} type="file" accept={TYPES.join(",")} onChange={onPick} className="sr-only" />
          {path && <button type="button" onClick={() => setPath(null)} className="flex items-center gap-1 text-xs text-ink-2 hover:underline"><X className="size-3" aria-hidden />Remove image</button>}
          <p className="text-xs text-ink-2">JPG, PNG or WebP, up to 5 MB.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-1 inline-block rounded bg-warn-bg px-2 py-0.5 text-xs font-semibold">{error}</p>}
    </div>
  );
}
