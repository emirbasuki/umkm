"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart/cart-context";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link
      href="/keranjang"
      aria-label={`Keranjang, ${count} item`}
      className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full border border-kartu bg-permukaan py-0 pl-4 pr-1.5 text-sm font-semibold text-teks transition-colors hover:border-batas-input md:border-transparent md:text-[15px]"
    >
      Keranjang
      <span
        aria-hidden
        className="inline-flex h-[30px] min-w-[30px] items-center justify-center rounded-full bg-aksen px-1.5 text-[13px] text-white md:h-8 md:min-w-8 md:text-sm"
      >
        {count}
      </span>
    </Link>
  );
}
