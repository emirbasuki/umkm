"use client";

import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import {
  type CartItem,
  cartAdd,
  cartClear,
  cartRemove,
  cartSetQty,
  cartUpdateSnapshot,
  getCartSnapshot,
  getServerCartSnapshot,
  subscribeCart,
} from "./cart-storage";

type CartContextValue = {
  items: readonly CartItem[];
  count: number;
  // false saat render server/hidrasi awal: isi keranjang belum bisa dipercaya.
  ready: boolean;
  add: typeof cartAdd;
  setQty: typeof cartSetQty;
  remove: typeof cartRemove;
  clear: typeof cartClear;
  updateSnapshot: typeof cartUpdateSnapshot;
};

const CartContext = createContext<CartContextValue | null>(null);

const noopSubscribe = () => () => {};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribeCart, getCartSnapshot, getServerCartSnapshot);
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      ready,
      add: cartAdd,
      setQty: cartSetQty,
      remove: cartRemove,
      clear: cartClear,
      updateSnapshot: cartUpdateSnapshot,
    }),
    [items, ready],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipakai di dalam CartProvider");
  return ctx;
}
