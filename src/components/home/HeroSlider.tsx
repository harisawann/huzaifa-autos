"use client";
import Image from "next/image";
import { useEffect, useState } from "react";

export function HeroSlider({ images, interval }: { images: { src: string; alt: string }[]; interval: number }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const multi = images.length > 1;

  useEffect(() => {
    if (!multi || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % images.length), interval);
    return () => clearInterval(id);
  }, [multi, paused, images.length, interval]);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-white/5" dir="ltr"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {images.map((img, n) => (
        <Image key={img.src} src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 560px, 100vw" priority={n === 0} unoptimized
          aria-hidden={n !== i} className={`object-cover transition-opacity duration-700 ${n === i ? "opacity-100" : "opacity-0"}`} />
      ))}
      {multi && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
          {images.map((img, n) => (
            <button key={img.src} type="button" aria-label={`Photo ${n + 1}`} aria-current={n === i} onClick={() => setI(n)}
              className={`size-2.5 rounded-full border border-white/70 transition ${n === i ? "bg-accent" : "bg-white/40"}`} />
          ))}
        </div>)}
    </div>
  );
}
