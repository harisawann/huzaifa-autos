"use client";
import Image from "next/image";
import { useState } from "react";
import { ImageOff } from "lucide-react";

export function ProductGallery({ images, name, label, empty }: { images: { url: string; alt: string | null }[]; name: string; label: string; empty: string }) {
  const [i, setI] = useState(0);
  if (images.length === 0) {
    return (
      <div className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-line bg-page text-ink-2">
        <ImageOff className="size-10" aria-hidden /><span className="text-sm">{empty}</span>
      </div>
    );
  }
  const current = images[i] ?? images[0];
  return (
    <div role="group" aria-label={label}>
      <div className="relative aspect-square overflow-hidden rounded-xl border border-line bg-gradient-to-b from-white to-page shadow-[var(--shadow-card)]">
        <Image key={current.url} src={current.url} alt={current.alt ?? name} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-contain animate-[fade-in_.35s_ease-out]" />
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto" dir="ltr">
          {images.map((img, idx) => (
            <li key={img.url}>
              <button type="button" onClick={() => setI(idx)} aria-label={`${idx + 1}`} aria-current={idx === i}
                className={`relative block size-16 overflow-hidden rounded-md border-2 bg-page transition active:scale-95 ${idx === i ? "border-accent shadow-sm" : "border-transparent hover:border-ink-3"}`}>
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
