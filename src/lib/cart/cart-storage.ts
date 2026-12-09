import { z } from "zod";
import { MAX_JENIS_ITEM, MAX_QTY_PER_ITEM } from "@/lib/toko-config";

export const CART_KEY = "toko-keranjang:v1";

// nama & hargaSaatDitambah hanya untuk tampilan; tidak pernah dikirim ke server.
export type CartItem = {
  productId: number;
  qty: number;
  hargaSaatDitambah: number;
  nama: string;
};

const itemSchema = z.object({
  productId: z.number().int().min(1).max(2147483647),
  qty: z.number().int().min(1).max(MAX_QTY_PER_ITEM),
  hargaSaatDitambah: z.number().int().min(0),
  nama: z.string().max(200),
});

export const EMPTY_CART: readonly CartItem[] = Object.freeze([]) as readonly CartItem[];

function parseRaw(raw: string | null): readonly CartItem[] {
  if (!raw) return EMPTY_CART;
  try {
    const json: unknown = JSON.parse(raw);
    if (!Array.isArray(json)) return EMPTY_CART;
    const seen = new Set<number>();
    const out: CartItem[] = [];
    for (const el of json) {
      const r = itemSchema.safeParse(el);
      if (!r.success || seen.has(r.data.productId)) continue;
      seen.add(r.data.productId);
      out.push(r.data);
      if (out.length >= MAX_JENIS_ITEM) break;
    }
    return out.length === 0 ? EMPTY_CART : out;
  } catch {
    return EMPTY_CART;
  }
}

// Cadangan di memori bila localStorage tidak bisa ditulis (mis. mode privat penuh).
let memoryRaw: string | null = null;
let useMemory = false;

let cachedRaw: string | null | undefined;
let cachedItems: readonly CartItem[] = EMPTY_CART;

function readRaw(): string | null {
  if (useMemory) return memoryRaw;
  try {
    return window.localStorage.getItem(CART_KEY);
  } catch {
    return memoryRaw;
  }
}

// Referensi stabil selama isi mentah tidak berubah (syarat useSyncExternalStore).
export function getCartSnapshot(): readonly CartItem[] {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parseRaw(raw);
  }
  return cachedItems;
}

export function getServerCartSnapshot(): readonly CartItem[] {
  return EMPTY_CART;
}

const listeners = new Set<() => void>();

export function subscribeCart(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CART_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(items: readonly CartItem[]) {
  const raw = items.length === 0 ? null : JSON.stringify(items);
  memoryRaw = raw;
  try {
    if (raw === null) window.localStorage.removeItem(CART_KEY);
    else window.localStorage.setItem(CART_KEY, raw);
    useMemory = false;
  } catch {
    useMemory = true;
  }
  listeners.forEach((l) => l());
}

export function cartAdd(item: Omit<CartItem, "qty">, maks: number = MAX_QTY_PER_ITEM, jumlah = 1) {
  const batas = Math.max(1, Math.min(maks, MAX_QTY_PER_ITEM));
  const items = getCartSnapshot();
  const ada = items.find((i) => i.productId === item.productId);
  if (ada) {
    const qty = Math.min(batas, ada.qty + jumlah);
    write(
      items.map((i) =>
        i.productId === item.productId
          ? { ...i, qty, nama: item.nama, hargaSaatDitambah: item.hargaSaatDitambah }
          : i,
      ),
    );
    return;
  }
  if (items.length >= MAX_JENIS_ITEM) return;
  write([...items, { ...item, qty: Math.min(batas, jumlah) }]);
}

export function cartSetQty(productId: number, qty: number) {
  const q = Math.max(1, Math.min(MAX_QTY_PER_ITEM, Math.trunc(qty) || 1));
  write(getCartSnapshot().map((i) => (i.productId === productId ? { ...i, qty: q } : i)));
}

export function cartRemove(productId: number) {
  write(getCartSnapshot().filter((i) => i.productId !== productId));
}

export function cartClear() {
  write([]);
}

// Perbarui snapshot tampilan (nama/harga) setelah dicocokkan dengan server.
export function cartUpdateSnapshot(productId: number, data: { nama: string; hargaSaatDitambah: number }) {
  write(getCartSnapshot().map((i) => (i.productId === productId ? { ...i, ...data } : i)));
}
