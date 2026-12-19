"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Thin progress bar shown the moment an internal link is clicked, so the visitor gets instant feedback
 * while the next page loads. It is only feedback: it hides again when the new page is on screen
 * (or after 15 s, so it can never hang). Uses a click listener, no polling, no animation library.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString();
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setActive(false); }, [pathname, search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      setActive(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setActive(false), 15000);
    };
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("click", onClick); if (timer.current) clearTimeout(timer.current); };
  }, []);

  return <div className={`nav-progress${active ? " is-active" : ""}`} role="progressbar" aria-hidden={!active} aria-label="Loading page" />;
}
