"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cartItemsSchema, type CartItem } from "@/lib/validation/checkout";

const KEY = "ha-cart-v1";
type Ctx = {
  items: CartItem[]; count: number; ready: boolean;
  add: (productId: string, quantity: number, max?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};
const CartContext = createContext<Ctx | null>(null);

/** Cart lives in the browser (localStorage). It stores only product ids + quantities, never prices. */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? cartItemsSchema.safeParse(JSON.parse(raw)) : null;
      if (parsed?.success) setItems(parsed.data);
    } catch { /* corrupt or blocked storage: start with an empty cart */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable */ }
  }, [items, ready]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY) return;
      try {
        const parsed = e.newValue ? cartItemsSchema.safeParse(JSON.parse(e.newValue)) : null;
        setItems(parsed?.success ? parsed.data : []);
      } catch { setItems([]); }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = useCallback((productId: string, quantity: number, max?: number) => {
    setItems((cur) => {
      const found = cur.find((i) => i.productId === productId);
      const cap = max && max > 0 ? max : 1000;
      const next = Math.min((found?.quantity ?? 0) + quantity, cap);
      return found ? cur.map((i) => (i.productId === productId ? { ...i, quantity: next } : i)) : [...cur, { productId, quantity: Math.min(quantity, cap) }];
    });
  }, []);
  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((cur) => cur.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(Math.max(Math.floor(quantity) || 1, 1), 1000) } : i)));
  }, []);
  const remove = useCallback((productId: string) => setItems((cur) => cur.filter((i) => i.productId !== productId)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<Ctx>(() => ({ items, count: items.reduce((n, i) => n + i.quantity, 0), ready, add, setQuantity, remove, clear }), [items, ready, add, setQuantity, remove, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
