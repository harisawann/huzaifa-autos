"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Boxes, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, Tags, Truck, Users, X } from "lucide-react";
import { signOut } from "@/app/admin/actions/auth";
import { ToastProvider } from "./Toast";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, staff: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/brands", label: "Brands & Vehicle Models", icon: Truck },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, staff: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag, staff: true },
  { href: "/admin/customers", label: "Customers", icon: Users, staff: true },
  { href: "/admin/settings", label: "Business Settings", icon: Settings },
];

export function AdminShell({ email, role, children }: { email: string; role: string; children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => role !== "staff" || n.staff);

  const nav = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 relative rounded-md px-3 py-2.5 text-sm font-semibold transition-all ${active ? "bg-accent text-navy shadow-md" : "text-white/80 hover:bg-white/10 hover:text-white hover:translate-x-0.5 rtl:hover:-translate-x-0.5"}`}>
            <Icon className="size-5 shrink-0" aria-hidden />{label}
          </Link>
        );
      })}
      <form action={signOut} className="mt-auto pt-3">
        <button type="submit" className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white">
          <LogOut className="size-5" aria-hidden />Logout
        </button>
      </form>
    </nav>
  );
  const brand = (
    <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
      <span className="grid size-9 place-items-center rounded bg-accent text-lg font-black text-navy" aria-hidden>H</span>
      <span className="font-extrabold leading-tight text-white" dir="ltr">HUZAIFA <span className="text-accent">AUTOS</span><span className="block text-xs font-medium text-white/60">Admin panel</span></span>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen lg:ps-64">
        <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col bg-navy lg:flex">{brand}{nav}</aside>

        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/90 px-4 shadow-sm backdrop-blur">
          <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="grid size-10 place-items-center rounded-md border border-ink-3 lg:hidden"><Menu className="size-5" /></button>
          <Link href="/en" target="_blank" className="hidden text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4 lg:inline">View website</Link>
          <p className="truncate text-sm text-ink-2" dir="ltr"><span className="font-semibold text-ink">{email}</span> · {role}</p>
        </div>

        {open && (
          <div className="fixed inset-0 z-40 animate-[fade-in_.2s_ease-out] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-navy/60" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col bg-navy">
              <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute end-3 top-4 text-white"><X className="size-5" /></button>
              {brand}{nav}
            </aside>
          </div>
        )}
        <main className="page-in p-4 sm:p-6">{children}</main>
      </div>
    </ToastProvider>
  );
}
