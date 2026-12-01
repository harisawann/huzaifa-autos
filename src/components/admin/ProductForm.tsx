"use client";
import Image from "next/image";
import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Star, Trash2, X } from "lucide-react";
import { saveProduct, registerProductImages, setPrimaryImage, deleteProductImage } from "@/app/admin/actions/products";
import { slugify } from "@/lib/utils";
import { storageUrl } from "@/lib/supabase/public";
import { uploadToStorage, validateImage } from "./ImageField";
import { ConfirmAction } from "./ConfirmDialog";
import { Field, btnAccent, btnOutline, inputCls, textareaCls } from "./ui";
import { useActionToast, useToast } from "./Toast";

export type ProductFormData = {
  id?: string; name_en: string; name_ur: string; slug: string; sku: string; category_id: string; brand_id: string;
  description_en: string; description_ur: string; price_pkr: string; sale_price_pkr: string; condition: "new" | "used" | "refurbished";
  is_published: boolean; is_featured: boolean; quantity: string; low_stock_threshold: string;
  part_numbers: { part_number: string; kind: "oem" | "aftermarket" | "other" }[];
  specifications: { key: string; value: string }[];
  compatibility: { vehicle_model_id: string; verified: boolean }[];
  images: { id: string; storage_path: string; is_primary: boolean }[];
};
export const emptyProduct: ProductFormData = {
  name_en: "", name_ur: "", slug: "", sku: "", category_id: "", brand_id: "", description_en: "", description_ur: "", price_pkr: "", sale_price_pkr: "",
  condition: "new", is_published: false, is_featured: false, quantity: "0", low_stock_threshold: "0", part_numbers: [], specifications: [], compatibility: [], images: [],
};

const sect = "rounded-lg border border-line bg-white p-5";
const h2 = "mb-4 text-base font-bold";
const check = "size-4 accent-navy";

function SetPrimary({ id }: { id: string }) {
  const [state, action, pending] = useActionState(setPrimaryImage, null);
  useActionToast(state);
  return <form action={action}><input type="hidden" name="id" value={id} /><button type="submit" disabled={pending} className="inline-flex h-8 items-center gap-1 rounded-md border border-ink-3 bg-white px-2 text-xs font-semibold hover:border-ink"><Star className="size-3.5" aria-hidden />Make main</button></form>;
}

export function ProductForm({ initial, categories, brands, models }: {
  initial: ProductFormData;
  categories: { id: string; name: string }[]; brands: { id: string; name: string }[];
  models: { id: string; name: string; brand_name: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [f, setF] = useState<ProductFormData>(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<{ file: File; url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [modelFilter, setModelFilter] = useState("");
  const set = <K extends keyof ProductFormData>(k: K, v: ProductFormData[K]) => setF((c) => ({ ...c, [k]: v }));
  const err = (k: string) => errors[k];

  useEffect(() => () => files.forEach((x) => URL.revokeObjectURL(x.url)), [files]);
  const compat = useMemo(() => new Map(f.compatibility.map((c) => [c.vehicle_model_id, c.verified])), [f.compatibility]);
  const shownModels = models.filter((m) => `${m.brand_name} ${m.name}`.toLowerCase().includes(modelFilter.toLowerCase()));

  function pickFiles(list: FileList | null) {
    if (!list) return;
    const next: { file: File; url: string }[] = [];
    for (const file of Array.from(list)) {
      const bad = validateImage(file);
      if (bad) { toast(false, `${file.name}: ${bad}`); continue; }
      next.push({ file, url: URL.createObjectURL(file) });
    }
    setFiles((c) => [...c, ...next].slice(0, 20));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setErrors({});
    const res = await saveProduct({
      ...f, id: f.id ?? null, category_id: f.category_id || null, brand_id: f.brand_id || null,
      sale_price_pkr: f.sale_price_pkr.trim() === "" ? "" : f.sale_price_pkr,
    });
    if (!res.ok) { setErrors(res.fieldErrors ?? {}); toast(false, res.message); setSaving(false); window.scrollTo({ top: 0, behavior: "smooth" }); return; }

    let imageNote = "";
    if (files.length) {
      const paths: string[] = []; let failed = 0;
      for (const x of files) { try { paths.push(await uploadToStorage(x.file, `products/${res.id}`)); } catch { failed++; } }
      if (paths.length) { const r = await registerProductImages(res.id, paths); if (!r?.ok) imageNote = ` ${r?.message ?? "Images could not be saved."}`; }
      if (failed) imageNote += ` ${failed} image${failed > 1 ? "s" : ""} failed to upload.`;
      setFiles([]);
    }
    toast(!imageNote, `Product saved.${imageNote}`);
    setSaving(false);
    if (!f.id) router.push(`/admin/products/${res.id}`); else router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <section className={sect}>
        <h2 className={h2}>Basic information</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Product name (English)" error={err("name_en")} htmlFor="name_en"><input id="name_en" value={f.name_en} className={inputCls} maxLength={200} aria-invalid={err("name_en") ? true : undefined}
            onChange={(e) => { set("name_en", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} /></Field>
          <Field label="Product name (Urdu)" error={err("name_ur")} htmlFor="name_ur"><input id="name_ur" value={f.name_ur} dir="rtl" lang="ur" className={`${inputCls} font-urdu`} maxLength={200} onChange={(e) => set("name_ur", e.target.value)} /></Field>
          <Field label="Product slug" hint="Part of the product's web link" error={err("slug")} htmlFor="slug"><input id="slug" dir="ltr" value={f.slug} className={inputCls} maxLength={80} aria-invalid={err("slug") ? true : undefined} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }} /></Field>
          <Field label="SKU" error={err("sku")} htmlFor="sku"><input id="sku" dir="ltr" value={f.sku} className={inputCls} maxLength={60} aria-invalid={err("sku") ? true : undefined} onChange={(e) => set("sku", e.target.value)} /></Field>
          <Field label="Description (English)" error={err("description_en")} htmlFor="de"><textarea id="de" rows={4} value={f.description_en} className={textareaCls} maxLength={5000} onChange={(e) => set("description_en", e.target.value)} /></Field>
          <Field label="Description (Urdu)" error={err("description_ur")} htmlFor="du"><textarea id="du" rows={4} dir="rtl" lang="ur" value={f.description_ur} className={`${textareaCls} font-urdu`} maxLength={5000} onChange={(e) => set("description_ur", e.target.value)} /></Field>
        </div>
      </section>

      <section className={sect}>
        <h2 className={h2}>Classification</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Category" htmlFor="cat"><select id="cat" value={f.category_id} className={inputCls} onChange={(e) => set("category_id", e.target.value)}><option value="">— None —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Vehicle brand" htmlFor="brand"><select id="brand" value={f.brand_id} className={inputCls} onChange={(e) => set("brand_id", e.target.value)}><option value="">— None —</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Condition" htmlFor="cond"><select id="cond" value={f.condition} className={inputCls} onChange={(e) => set("condition", e.target.value as ProductFormData["condition"])}><option value="new">New</option><option value="used">Used</option><option value="refurbished">Refurbished</option></select></Field>
        </div>
      </section>

      <section className={sect}>
        <h2 className={h2}>Price and stock</h2>
        <div className="grid gap-4 md:grid-cols-4" dir="ltr">
          <Field label="Regular price (PKR)" error={err("price_pkr")} htmlFor="price"><input id="price" inputMode="decimal" value={f.price_pkr} className={inputCls} aria-invalid={err("price_pkr") ? true : undefined} onChange={(e) => set("price_pkr", e.target.value)} /></Field>
          <Field label="Sale price (PKR, optional)" hint="Customers pay this when set" error={err("sale_price_pkr")} htmlFor="sale"><input id="sale" inputMode="decimal" value={f.sale_price_pkr} className={inputCls} aria-invalid={err("sale_price_pkr") ? true : undefined} onChange={(e) => set("sale_price_pkr", e.target.value)} /></Field>
          <Field label="Stock quantity" error={err("quantity")} htmlFor="qty"><input id="qty" inputMode="numeric" value={f.quantity} className={inputCls} aria-invalid={err("quantity") ? true : undefined} onChange={(e) => set("quantity", e.target.value)} /></Field>
          <Field label="Low-stock alert at" hint="Alert when stock is at or below this" error={err("low_stock_threshold")} htmlFor="low"><input id="low" inputMode="numeric" value={f.low_stock_threshold} className={inputCls} onChange={(e) => set("low_stock_threshold", e.target.value)} /></Field>
        </div>
      </section>

      <section className={sect}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-bold">Part numbers</h2>
          <button type="button" className={btnOutline} onClick={() => set("part_numbers", [...f.part_numbers, { part_number: "", kind: "oem" }])}><Plus className="size-4" aria-hidden />Add part number</button></div>
        {f.part_numbers.length === 0 && <p className="text-sm text-ink-2">No part numbers yet. Customers can search by these (partial search works).</p>}
        <div className="space-y-2" dir="ltr">
          {f.part_numbers.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label="Part number" value={p.part_number} maxLength={80} className={inputCls} placeholder="e.g. S1234-56789" onChange={(e) => set("part_numbers", f.part_numbers.map((x, j) => j === i ? { ...x, part_number: e.target.value } : x))} />
              <select aria-label="Type" value={p.kind} className={`${inputCls} max-w-40`} onChange={(e) => set("part_numbers", f.part_numbers.map((x, j) => j === i ? { ...x, kind: e.target.value as typeof p.kind } : x))}><option value="oem">OEM</option><option value="aftermarket">Aftermarket</option><option value="other">Other</option></select>
              <button type="button" aria-label="Remove part number" className="grid size-10 shrink-0 place-items-center rounded-md border border-ink-3 hover:border-ink" onClick={() => set("part_numbers", f.part_numbers.filter((_, j) => j !== i))}><X className="size-4" /></button>
            </div>))}
        </div>
      </section>

      <section className={sect}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-bold">Specifications</h2>
          <button type="button" className={btnOutline} onClick={() => set("specifications", [...f.specifications, { key: "", value: "" }])}><Plus className="size-4" aria-hidden />Add row</button></div>
        {f.specifications.length === 0 && <p className="text-sm text-ink-2">Optional details such as material, size or weight.</p>}
        <div className="space-y-2">
          {f.specifications.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label="Specification name" value={s.key} maxLength={60} className={inputCls} placeholder="Name (e.g. Material)" onChange={(e) => set("specifications", f.specifications.map((x, j) => j === i ? { ...x, key: e.target.value } : x))} />
              <input aria-label="Specification value" value={s.value} maxLength={200} className={inputCls} placeholder="Value" onChange={(e) => set("specifications", f.specifications.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} />
              <button type="button" aria-label="Remove row" className="grid size-10 shrink-0 place-items-center rounded-md border border-ink-3 hover:border-ink" onClick={() => set("specifications", f.specifications.filter((_, j) => j !== i))}><X className="size-4" /></button>
            </div>))}
        </div>
      </section>

      <section className={sect}>
        <h2 className="mb-1 text-base font-bold">Compatible vehicle models</h2>
        <p className="mb-3 text-sm text-ink-2">Tick only models you have <strong>verified</strong>. The website shows a model only when &quot;Verified&quot; is ticked.</p>
        {models.length === 0 ? <p className="rounded bg-page p-3 text-sm">No vehicle models exist yet. <Link href="/admin/brands" className="font-semibold underline decoration-accent decoration-2 underline-offset-4">Add models first.</Link></p> : (
          <>
            <input aria-label="Filter models" value={modelFilter} onChange={(e) => setModelFilter(e.target.value)} placeholder="Filter models..." className={`${inputCls} mb-3 max-w-xs`} />
            <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-md border border-line">
              {shownModels.map((m) => {
                const on = compat.has(m.id);
                return (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-sm">
                    <label className="flex items-center gap-2 font-medium"><input type="checkbox" className={check} checked={on}
                      onChange={(e) => set("compatibility", e.target.checked ? [...f.compatibility, { vehicle_model_id: m.id, verified: true }] : f.compatibility.filter((c) => c.vehicle_model_id !== m.id))} />{m.brand_name} {m.name}</label>
                    <label className={`flex items-center gap-2 text-xs ${on ? "" : "opacity-40"}`}><input type="checkbox" className={check} disabled={!on} checked={compat.get(m.id) ?? false}
                      onChange={(e) => set("compatibility", f.compatibility.map((c) => c.vehicle_model_id === m.id ? { ...c, verified: e.target.checked } : c))} />Verified</label>
                  </li>);
              })}
            </ul>
          </>)}
      </section>

      <section className={sect}>
        <h2 className={h2}>Images</h2>
        {f.images.length > 0 && (
          <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {f.images.map((img) => { const u = storageUrl(img.storage_path); return (
              <li key={img.id} className="overflow-hidden rounded-lg border border-line">
                <div className="relative aspect-square bg-page">{u && <Image src={u} alt="" fill sizes="200px" className="object-cover" />}
                  {img.is_primary && <span className="absolute start-2 top-2 rounded bg-accent px-2 py-0.5 text-xs font-bold text-ink">Main</span>}</div>
                <div className="flex flex-wrap gap-1 p-2">{!img.is_primary && <SetPrimary id={img.id} />}
                  <ConfirmAction compact triggerLabel="Delete" action={deleteProductImage} fields={{ id: img.id }} title="Delete this image?" message="The image is removed from the website and from storage." /></div>
              </li>); })}
          </ul>)}
        {files.length > 0 && (
          <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {files.map((x, i) => (<li key={x.url} className="relative overflow-hidden rounded-lg border border-dashed border-ink-3"><div className="relative aspect-square bg-page"><Image src={x.url} alt="" fill unoptimized sizes="200px" className="object-cover" /></div>
              <button type="button" aria-label="Remove" onClick={() => setFiles((c) => c.filter((_, j) => j !== i))} className="absolute end-1 top-1 grid size-7 place-items-center rounded-full bg-white shadow"><Trash2 className="size-3.5" /></button>
              <p className="px-2 py-1 text-xs text-ink-2">Will upload on save</p></li>))}
          </ul>)}
        <label className={`${btnOutline} cursor-pointer`}>Choose images<input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { pickFiles(e.target.files); e.target.value = ""; }} /></label>
        <p className="mt-2 text-xs text-ink-2">JPG, PNG or WebP, up to 5 MB each. The first image becomes the main image.</p>
      </section>

      <section className={sect}>
        <h2 className={h2}>Publishing</h2>
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className={check} checked={f.is_published} onChange={(e) => set("is_published", e.target.checked)} />Published (visible on the website)</label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className={check} checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />Featured on the homepage</label>
        </div>
      </section>

      <div className="sticky bottom-0 -mx-4 flex gap-2 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <button type="submit" disabled={saving} className={btnAccent}>{saving && <Loader2 className="size-4 animate-spin" aria-hidden />}{saving ? "Saving..." : f.id ? "Save changes" : "Create product"}</button>
        <Link href="/admin/products" className={btnOutline}>Back to products</Link>
      </div>
    </form>
  );
}
