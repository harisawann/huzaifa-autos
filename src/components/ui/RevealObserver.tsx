"use client";
import { useEffect } from "react";

/** The inline script that adds the "js" class before the first paint (see layout files). */
export const JS_FLAG_SCRIPT = "document.documentElement.classList.add('js')";

/**
 * One IntersectionObserver for the whole page. It reveals every [data-reveal] element once,
 * including elements that stream in later (it watches the DOM for additions).
 * No scroll listeners. If the visitor prefers reduced motion, everything is shown immediately.
 */
export function RevealObserver() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-in"));
      document.documentElement.classList.remove("js");
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    const scan = (root: ParentNode) => root.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => io.observe(el));
    scan(document);
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return; queued = true;
      requestAnimationFrame(() => { queued = false; scan(document); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
