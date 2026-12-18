import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { BeverageChoice } from "./beverages";

export type CartItem = {
  key: string;
  productId: string;
  variantId?: string;
  colorCount?: number;
  beverageChoice?: BeverageChoice;
  name: string;
  details: string[];
  cash: number;
  card: number | null;
  qty: number;
  leadDays: number;
};

type CartCtx = {
  items: CartItem[];
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  count: number;
  bump: number;
};

const Ctx = createContext<CartCtx | null>(null);
const STORAGE = "bnt-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // Local storage can be unavailable or contain invalid JSON; start with an empty cart.
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE, JSON.stringify(items));
  }, [items, loaded]);

  const add: CartCtx["add"] = (item) => {
    setItems((prev) => [...prev, { ...item, key: `${Date.now()}-${prev.length}` }]);
    setBump((b) => b + 1);
  };
  const setQty = (key: string, qty: number) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, qty: Math.max(1, qty) } : i)));
  const remove = (key: string) => setItems((prev) => prev.filter((i) => i.key !== key));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return (
    <Ctx.Provider value={{ items, add, setQty, remove, clear, count, bump }}>{children}</Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside provider");
  return c;
}
