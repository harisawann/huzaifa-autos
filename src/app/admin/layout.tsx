import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/noto-nastaliq-urdu/400.css";
import "../globals.css";
import { Suspense } from "react";
import { JS_FLAG_SCRIPT, RevealObserver } from "@/components/ui/RevealObserver";
import { NavProgress } from "@/components/ui/NavProgress";

export const metadata: Metadata = {
  title: { default: "Admin | Huzaifa Autos", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: JS_FLAG_SCRIPT }} /></head>
      <body className="bg-page font-sans text-ink antialiased"><RevealObserver /><Suspense fallback={null}><NavProgress /></Suspense>{children}</body>
    </html>
  );
}
