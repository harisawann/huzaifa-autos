import Link from "next/link";
import { Container } from "@/components/ui/Container";

/** Shown for unknown products, brands, categories and pages. Both languages, since no locale is available here. */
export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-6xl font-extrabold text-warn-fg" dir="ltr">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-ink-2">The page you are looking for does not exist or is no longer available.</p>
      <p className="mt-4 text-ink-2" lang="ur" dir="rtl">آپ جو صفحہ تلاش کر رہے ہیں وہ موجود نہیں یا اب دستیاب نہیں۔</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/en" className="inline-flex h-10 items-center rounded-md bg-navy px-4 text-sm font-semibold text-white">Homepage</Link>
        <Link href="/ur" lang="ur" className="inline-flex h-10 items-center rounded-md border border-ink-3 px-4 text-sm font-semibold">ہوم پیج</Link>
      </div>
    </Container>
  );
}
