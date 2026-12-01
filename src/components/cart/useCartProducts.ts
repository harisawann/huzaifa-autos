"use client";
import { useCallback, useEffect, useState } from "react";
import { loadCartProducts } from "@/app/actions/cart";
import type { ProductCardData } from "@/types/catalog";
import { useCart } from "./CartProvider";

/** Loads the CURRENT price/stock for everything in the cart from the server. */
export function useCartProducts() {
  const { items, ready } = useCart();
  const [products, setProducts] = useState<Map<string, ProductCardData>>(new Map());
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const ids = items.map((i) => i.productId).sort().join(",");

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    if (!ids) { setProducts(new Map()); setState("ready"); return; }
    setState((s) => (s === "ready" ? s : "loading"));
    loadCartProducts(ids.split(",")).then((res) => {
      if (cancelled) return;
      if (!res.ok) { setState("error"); return; }
      setProducts(new Map(res.products.map((p) => [p.id, p])));
      setState("ready");
    });
    return () => { cancelled = true; };
  }, [ids, ready, attempt]);

  const retry = useCallback(() => { setState("loading"); setAttempt((n) => n + 1); }, []);
  return { products, state, retry };
}
