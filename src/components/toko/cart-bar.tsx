"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart/cart-context";
import { formatRupiah } from "@/lib/format";

// Bar keranjang menempel di bawah, hanya di HP dan hanya bila keranjang berisi.
// Total dihitung dari harga yang tersimpan di perangkat, jadi hanya perkiraan;
// total final dihitung server saat pesanan dibuat.
export function CartBar() {
  const { items, count, ready } = useCart();
  const pathname = usePathname();
  if (!ready || count === 0 || pathname.startsWith("/keranjang")) return null;
  const perkiraan = items.reduce((n, i) => n + i.hargaSaatDitambah * i.qty, 0);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-kartu bg-permukaan px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-teks-sekunder">{count} item, perkiraan total</p>
          <p className="text-lg font-bold tabular-nums text-teks">{formatRupiah(perkiraan)}</p>
        </div>
        <Link
          href="/keranjang"
          className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-aksen px-4 text-[15px] font-semibold text-white transition-colors hover:bg-aksen-hover"
        >
          Lihat keranjang
        </Link>
      </div>
    </div>
  );
}
