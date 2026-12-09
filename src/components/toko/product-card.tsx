import Image from "next/image";
import { BATAS_STOK_TAMPIL, MAX_QTY_PER_ITEM } from "@/lib/toko-config";
import { AddToCartButton } from "./add-to-cart-button";

export type ProductCardData = {
  id: number;
  nama: string;
  deskripsi: string | null;
  harga: number;
  stok: number;
  fotoUrl: string | null;
};

export function ProductCard({ produk }: { produk: ProductCardData }) {
  return (
    <li className="flex flex-col gap-2 rounded-[18px] border border-kartu bg-permukaan p-2 pb-2.5 transition-colors hover:border-batas-input md:gap-2.5 md:rounded-[22px] md:p-2.5 md:pb-3.5">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-foto-kosong md:rounded-2xl">
        {produk.fotoUrl ? (
          <Image
            src={produk.fotoUrl}
            alt={`Foto ${produk.nama}`}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div aria-hidden className="flex h-full w-full items-center justify-center text-xs text-teks-sekunder md:text-[13px]">
            Belum ada foto
          </div>
        )}
      </div>
      <div className="flex flex-col gap-[3px] px-1 md:gap-1 md:px-1.5">
        <h2 className="break-words text-[15px] font-semibold leading-tight text-teks md:text-[17px]">{produk.nama}</h2>
        {produk.deskripsi ? (
          <p className="whitespace-pre-line break-words text-[13px] leading-[1.4] text-teks-sekunder md:text-sm md:leading-[1.45]">
            {produk.deskripsi}
          </p>
        ) : null}
        {produk.stok <= BATAS_STOK_TAMPIL ? (
          <p className="text-xs font-semibold text-teks-aksen md:mt-0.5 md:text-[13px]">Tinggal {produk.stok}</p>
        ) : null}
      </div>
      <AddToCartButton
        productId={produk.id}
        nama={produk.nama}
        harga={produk.harga}
        maks={Math.min(produk.stok, MAX_QTY_PER_ITEM)}
      />
    </li>
  );
}
