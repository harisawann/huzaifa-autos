import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdminPage } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";
import { CategoryForm } from "@/components/admin/forms";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Category" };

export default async function CategoryEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("admin");
  const { id } = await params;
  if (id === "new") return (<><PageHeader title="Add category" /><CategoryForm /></>);
  if (!z.string().uuid().safeParse(id).success) notFound();
  const { data } = await (await createClient()).from("categories").select("id,name,name_ur,slug,description,sort_order,is_active,image_path").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (<><PageHeader title={`Edit category: ${data.name}`} /><CategoryForm category={data} /></>);
}
