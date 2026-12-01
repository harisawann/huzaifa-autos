import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/admin/auth";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

/** Authoritative gate for every admin page: no valid administrator, no page. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminContext();
  if (!ctx) redirect("/admin/login?error=unauthorized");
  return <AdminShell email={ctx.email} role={ctx.role}>{children}</AdminShell>;
}
