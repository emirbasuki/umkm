"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart/cart-context";
import { formatRupiah } from "@/lib/format";
import { MAX_JENIS_ITEM } from "@/lib/toko-config";

// Baris bawah kartu produk: harga dan tombol tambah (bulat). Bila produk sudah di
// keranjang, tombol menampilkan jumlahnya dengan warna aksen.
export function AddToCartButton({
  productId,
  nama,
  harga,
  maks,
}: {
  productId: number;
  nama: string;
  harga: number;
  maks: number;
}) {
  const { items, add } = useCart();
  const [pesan, setPesan] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const diKeranjang = items.find((i) => i.productId === productId)?.qty ?? 0;
  const penuhJenis = diKeranjang === 0 && items.length >= MAX_JENIS_ITEM;
  const habis = diKeranjang >= maks || penuhJenis;

  function onClick() {
    add({ productId, nama, hargaSaatDitambah: harga }, maks);
    setPesan(`${nama} ditambahkan ke keranjang`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPesan(""), 2000);
  }

  const label =
    diKeranjang > 0
      ? habis
        ? `${nama}, ${diKeranjang} di keranjang. Jumlah maksimal tercapai`
        : `${nama}, ${diKeranjang} di keranjang. Tambah lagi`
      : `Tambah ${nama} ke keranjang`;

  return (
    <div className="mt-auto">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pl-1 md:pl-1.5">
        <p className="min-w-0 text-base font-bold tabular-nums text-teks md:text-[19px]">{formatRupiah(harga)}</p>
        {diKeranjang > 0 ? (
          <button
            type="button"
            onClick={onClick}
            disabled={habis}
            aria-label={label}
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-aksen px-3 text-sm font-bold text-white transition-colors hover:bg-aksen-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {diKeranjang}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClick}
            disabled={habis}
            aria-label={label}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-teks text-permukaan transition-colors hover:bg-teks-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {pesan}
      </p>
      {habis ? (
        <p className="mt-1.5 px-1 text-xs font-medium text-teks-sekunder md:px-1.5">
          {penuhJenis
            ? `Keranjang penuh (maks. ${MAX_JENIS_ITEM} jenis produk)`
            : "Jumlah maksimal sudah di keranjang"}
        </p>
      ) : null}
    </div>
  );
}
