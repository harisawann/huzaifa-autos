"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { adjustStock, setOrderStatus, addOrderNote, savePaymentInfo, saveSettings } from "@/app/admin/actions/operations";
import { useActionToast } from "./Toast";
import { Field, ORDER_STATUSES, STATUS_LABEL, btnAccent, btnPrimary, inputCls, textareaCls } from "./ui";

const Spin = ({ on }: { on: boolean }) => (on ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null);

export function StockAdjustForm({ id, quantity, threshold, canEditThreshold }: { id: string; quantity: number; threshold: number; canEditThreshold: boolean }) {
  const [state, action, pending] = useActionState(adjustStock, null);
  useActionToast(state);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2" dir="ltr">
      <input type="hidden" name="id" value={id} />
      <label className="text-xs font-semibold text-ink-2">Stock<input name="quantity" type="number" min={0} step={1} defaultValue={quantity} required className={`${inputCls} mt-1 w-24`} /></label>
      {canEditThreshold && <label className="text-xs font-semibold text-ink-2">Alert at<input name="threshold" type="number" min={0} step={1} defaultValue={threshold} className={`${inputCls} mt-1 w-24`} /></label>}
      <label className="text-xs font-semibold text-ink-2">Reason (optional)<input name="note" maxLength={200} placeholder="e.g. New stock received" className={`${inputCls} mt-1 w-48`} /></label>
      <button type="submit" disabled={pending} className={btnPrimary}><Spin on={pending} />Save</button>
    </form>
  );
}

export function OrderStatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setOrderStatus, null);
  useActionToast(state);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Field label="Status" htmlFor="status"><select id="status" name="status" defaultValue={status} className={inputCls}>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></Field>
      <Field label="Note (optional)" htmlFor="snote"><input id="snote" name="note" maxLength={500} className={inputCls} placeholder="Shown in the status history" /></Field>
      <p className="text-xs text-ink-2">Cancelling an order puts its items back into stock automatically.</p>
      <button type="submit" disabled={pending} className={btnAccent}><Spin on={pending} />Update status</button>
    </form>
  );
}

export function OrderNoteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(addOrderNote, null);
  useActionToast(state);
  return (
    <form action={action} key={state?.ok ? Date.now() : "k"} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <textarea name="body" rows={3} maxLength={2000} required aria-label="Internal note" placeholder="Internal note (customers never see this)" className={textareaCls} />
      <button type="submit" disabled={pending} className={btnPrimary}><Spin on={pending} />Add note</button>
    </form>
  );
}

export function PaymentInfoForm({ id, value }: { id: string; value: string }) {
  const [state, action, pending] = useActionState(savePaymentInfo, null);
  useActionToast(state);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <textarea name="payment_info" rows={2} maxLength={500} defaultValue={value} aria-label="Payment information" placeholder="e.g. Cash on delivery, advance received via bank transfer" className={textareaCls} />
      <button type="submit" disabled={pending} className={btnPrimary}><Spin on={pending} />Save</button>
    </form>
  );
}

export type SettingsData = Record<"business_name" | "city" | "country" | "shop_address" | "phone" | "email" | "whatsapp_number" | "opening_hours" | "delivery_info" | "website_info" | "announcement_en" | "announcement_ur" | "social_facebook" | "social_instagram" | "social_youtube" | "social_tiktok", string>;

export function SettingsForm({ initial }: { initial: SettingsData }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  useActionToast(state);
  const fe = state?.fieldErrors ?? {};
  const t = (name: keyof SettingsData, label: string, opts: { hint?: string; ltr?: boolean; rtl?: boolean; area?: boolean } = {}) => (
    <Field label={label} hint={opts.hint} error={fe[name]} htmlFor={name}>
      {opts.area
        ? <textarea id={name} name={name} rows={3} defaultValue={initial[name]} className={textareaCls} aria-invalid={fe[name] ? true : undefined} />
        : <input id={name} name={name} defaultValue={initial[name]} dir={opts.rtl ? "rtl" : opts.ltr ? "ltr" : undefined} lang={opts.rtl ? "ur" : undefined} className={`${inputCls} ${opts.rtl ? "font-urdu" : ""}`} aria-invalid={fe[name] ? true : undefined} />}
    </Field>
  );
  const sect = "rounded-lg border border-line bg-white p-5";
  return (
    <form action={action} className="space-y-6">
      <section className={sect}><h2 className="mb-4 text-base font-bold">Business</h2><div className="grid gap-4 md:grid-cols-2">
        {t("business_name", "Business name")}{t("shop_address", "Shop address")}{t("city", "City")}{t("country", "Country")}
        {t("opening_hours", "Opening hours", { area: true })}
      </div></section>
      <section className={sect}><h2 className="mb-4 text-base font-bold">Contact</h2><div className="grid gap-4 md:grid-cols-3">
        {t("phone", "Phone", { ltr: true })}
        {t("whatsapp_number", "WhatsApp number", { ltr: true, hint: "Digits with country code, e.g. 923001234567" })}
        {t("email", "Email", { ltr: true })}
      </div></section>
      <section className={sect}><h2 className="mb-4 text-base font-bold">Website text</h2><div className="grid gap-4 md:grid-cols-2">
        {t("announcement_en", "Announcement bar (English)")}{t("announcement_ur", "Announcement bar (Urdu)", { rtl: true })}
        {t("delivery_info", "Delivery information", { area: true })}{t("website_info", "About the business (short)", { area: true })}
      </div></section>
      <section className={sect}><h2 className="mb-4 text-base font-bold">Social links</h2><div className="grid gap-4 md:grid-cols-2">
        {t("social_facebook", "Facebook URL", { ltr: true })}{t("social_instagram", "Instagram URL", { ltr: true })}
        {t("social_youtube", "YouTube URL", { ltr: true })}{t("social_tiktok", "TikTok URL", { ltr: true })}
      </div></section>
      <div><button type="submit" disabled={pending} className={btnAccent}><Spin on={pending} />Save settings</button></div>
    </form>
  );
}
