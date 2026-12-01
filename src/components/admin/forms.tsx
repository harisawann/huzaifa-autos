"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/auth";
import { slugify } from "@/lib/utils";
import { useToast } from "./Toast";
import { Field, btnAccent, btnOutline, inputCls, textareaCls } from "./ui";
import { ImageField } from "./ImageField";
import { saveCategory } from "@/app/admin/actions/categories";
import { saveBrand, saveModel } from "@/app/admin/actions/brands";

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** Runs a server action, shows a toast, and optionally navigates or resets when it succeeds. */
function useAdminForm(action: Action, opts: { redirectTo?: string; reset?: boolean } = {}) {
  const [state, formAction, pending] = useActionState(action, null);
  const toast = useToast();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.message) return;
    toast(state.ok, state.message);
    if (state.ok) { if (opts.redirectTo) router.push(opts.redirectTo); else { router.refresh(); if (opts.reset) formRef.current?.reset(); } }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return { state, formAction, pending, formRef, err: (k: string) => state?.fieldErrors?.[k] };
}

export function SubmitButton({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return <button type="submit" disabled={pending} className={btnAccent}>{pending && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}</button>;
}

/** Slug input that follows the English name until the admin edits it by hand. */
function useSlug(initialName: string, initialSlug: string) {
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  const [touched, setTouched] = useState(Boolean(initialSlug));
  return {
    name, slug,
    onName: (v: string) => { setName(v); if (!touched) setSlug(slugify(v)); },
    onSlug: (v: string) => { setTouched(true); setSlug(v); },
  };
}

const check = "size-4 accent-navy";

export function CategoryForm({ category }: { category?: { id: string; name: string; name_ur: string | null; slug: string; description: string | null; sort_order: number; is_active: boolean; image_path: string | null } }) {
  const f = useAdminForm(saveCategory, { redirectTo: "/admin/categories" });
  const s = useSlug(category?.name ?? "", category?.slug ?? "");
  return (
    <form ref={f.formRef} action={f.formAction} className="max-w-2xl space-y-4 rounded-lg border border-line bg-white p-5">
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name (English)" error={f.err("name")} htmlFor="name"><input id="name" name="name" value={s.name} onChange={(e) => s.onName(e.target.value)} required maxLength={100} className={inputCls} aria-invalid={f.err("name") ? true : undefined} /></Field>
        <Field label="Name (Urdu)" error={f.err("name_ur")} htmlFor="name_ur"><input id="name_ur" name="name_ur" dir="rtl" lang="ur" defaultValue={category?.name_ur ?? ""} maxLength={100} className={`${inputCls} font-urdu`} /></Field>
      </div>
      <Field label="Web address (slug)" hint="Used in the page link, e.g. brake-system" error={f.err("slug")} htmlFor="slug"><input id="slug" name="slug" dir="ltr" value={s.slug} onChange={(e) => s.onSlug(e.target.value)} required maxLength={80} className={inputCls} aria-invalid={f.err("slug") ? true : undefined} /></Field>
      <Field label="Description" error={f.err("description")} htmlFor="description"><textarea id="description" name="description" rows={3} maxLength={500} defaultValue={category?.description ?? ""} className={textareaCls} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display order" hint="Smaller numbers appear first" error={f.err("sort_order")} htmlFor="sort_order"><input id="sort_order" name="sort_order" type="number" min={0} max={9999} defaultValue={category?.sort_order ?? 0} className={inputCls} dir="ltr" /></Field>
        <label className="flex items-center gap-2 pt-6 text-sm font-medium"><input type="checkbox" name="is_active" defaultChecked={category?.is_active ?? true} className={check} />Active (visible on the website)</label>
      </div>
      <ImageField name="image_path" folder="categories" initialPath={category?.image_path} label="Category image" />
      {f.err("image_path") && <p className="text-xs font-semibold">{f.err("image_path")}</p>}
      <div className="flex gap-2 pt-2"><SubmitButton pending={f.pending}>{category ? "Save changes" : "Create category"}</SubmitButton><Link href="/admin/categories" className={btnOutline}>Cancel</Link></div>
    </form>
  );
}

export function BrandForm({ brand }: { brand?: { id: string; name: string; name_ur: string | null; slug: string; sort_order: number; is_active: boolean } }) {
  const f = useAdminForm(saveBrand, brand ? { redirectTo: "/admin/brands" } : { reset: true });
  const s = useSlug(brand?.name ?? "", brand?.slug ?? "");
  return (
    <form key={brand?.id ?? "new"} ref={f.formRef} action={f.formAction} className="space-y-3">
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <Field label="Name (English)" error={f.err("name")} htmlFor="b-name"><input id="b-name" name="name" value={s.name} onChange={(e) => s.onName(e.target.value)} required className={inputCls} /></Field>
      <Field label="Name (Urdu)" htmlFor="b-ur"><input id="b-ur" name="name_ur" dir="rtl" lang="ur" defaultValue={brand?.name_ur ?? ""} className={`${inputCls} font-urdu`} /></Field>
      <Field label="Web address (slug)" error={f.err("slug")} htmlFor="b-slug"><input id="b-slug" name="slug" dir="ltr" value={s.slug} onChange={(e) => s.onSlug(e.target.value)} required className={inputCls} /></Field>
      <div className="grid grid-cols-2 items-end gap-3">
        <Field label="Order" htmlFor="b-order"><input id="b-order" name="sort_order" type="number" min={0} defaultValue={brand?.sort_order ?? 0} className={inputCls} dir="ltr" /></Field>
        <label className="flex items-center gap-2 pb-2 text-sm font-medium"><input type="checkbox" name="is_active" defaultChecked={brand?.is_active ?? true} className={check} />Active</label>
      </div>
      <div className="flex gap-2"><SubmitButton pending={f.pending}>{brand ? "Save brand" : "Add brand"}</SubmitButton>{brand && <Link href="/admin/brands" className={btnOutline}>Cancel</Link>}</div>
    </form>
  );
}

export function ModelForm({ brands, model, defaultBrandId }: { brands: { id: string; name: string }[]; defaultBrandId?: string; model?: { id: string; brand_id: string; name: string; name_ur: string | null; slug: string; year_from: number | null; year_to: number | null; is_active: boolean } }) {
  const f = useAdminForm(saveModel, model ? { redirectTo: "/admin/brands" } : { reset: true });
  const s = useSlug(model?.name ?? "", model?.slug ?? "");
  return (
    <form key={model?.id ?? "new"} ref={f.formRef} action={f.formAction} className="space-y-3">
      {model && <input type="hidden" name="id" value={model.id} />}
      <Field label="Brand" error={f.err("brand_id")} htmlFor="m-brand">
        <select id="m-brand" name="brand_id" defaultValue={model?.brand_id ?? defaultBrandId ?? ""} required className={inputCls}><option value="" disabled>Choose a brand</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      </Field>
      <Field label="Model name (English)" error={f.err("name")} htmlFor="m-name"><input id="m-name" name="name" value={s.name} onChange={(e) => s.onName(e.target.value)} required className={inputCls} /></Field>
      <Field label="Model name (Urdu, optional)" htmlFor="m-ur"><input id="m-ur" name="name_ur" dir="rtl" lang="ur" defaultValue={model?.name_ur ?? ""} className={`${inputCls} font-urdu`} /></Field>
      <Field label="Web address (slug)" error={f.err("slug")} htmlFor="m-slug"><input id="m-slug" name="slug" dir="ltr" value={s.slug} onChange={(e) => s.onSlug(e.target.value)} required className={inputCls} /></Field>
      <div className="grid grid-cols-2 gap-3" dir="ltr">
        <Field label="Year from (optional)" error={f.err("year_from")} htmlFor="m-yf"><input id="m-yf" name="year_from" type="number" min={1950} max={2100} defaultValue={model?.year_from ?? ""} className={inputCls} /></Field>
        <Field label="Year to (optional)" error={f.err("year_to")} htmlFor="m-yt"><input id="m-yt" name="year_to" type="number" min={1950} max={2100} defaultValue={model?.year_to ?? ""} className={inputCls} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="is_active" defaultChecked={model?.is_active ?? true} className={check} />Active</label>
      <div className="flex gap-2"><SubmitButton pending={f.pending}>{model ? "Save model" : "Add model"}</SubmitButton>{model && <Link href="/admin/brands" className={btnOutline}>Cancel</Link>}</div>
    </form>
  );
}
