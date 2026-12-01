import { Truck } from "lucide-react";

export function AnnouncementBar({ text }: { text: string }) {
  return <div className="bg-accent px-4 py-2 text-center text-xs font-semibold text-ink sm:text-sm">{text}</div>;
}

/** Slow scrolling list of the brands the shop serves. Decorative, so hidden from screen readers. */
export function BrandMarquee({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const row = Array.from({ length: 6 }, () => names).flat();
  return (
    <div className="overflow-hidden border-b border-line bg-white py-2.5 text-ink-2" aria-hidden dir="ltr">
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-xs font-semibold uppercase tracking-widest">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex gap-10">
            {row.map((n, i) => (
              <span key={`${copy}-${i}`} className="inline-flex items-center gap-10">
                {n}
                <Truck className="size-3.5 text-warn-fg" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
