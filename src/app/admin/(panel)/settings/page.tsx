import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm, type SettingsData } from "@/components/admin/OpsForms";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Business settings" };

export default async function SettingsPage() {
  await requireAdminPage("admin");
  const { data, error } = await (await createClient()).from("business_settings").select("*").eq("id", 1).maybeSingle();
  const g = (k: string) => String((data as Record<string, unknown> | null)?.[k] ?? "");
  const keys = ["business_name", "city", "country", "shop_address", "phone", "email", "whatsapp_number", "opening_hours", "delivery_info", "website_info", "announcement_en", "announcement_ur", "social_facebook", "social_instagram", "social_youtube", "social_tiktok"] as const;
  const initial = Object.fromEntries(keys.map((k) => [k, g(k)])) as SettingsData;
  return (
    <>
      <PageHeader title="Business settings" subtitle="These details appear on the public website. Leave a field empty to hide it." />
      {(error || !data) && <p role="alert" className="mb-4 rounded border border-warn-fg/40 bg-warn-bg p-3 text-sm font-semibold">Settings could not be loaded. Make sure all database setup files have been run.</p>}
      <SettingsForm initial={initial} />
    </>
  );
}
