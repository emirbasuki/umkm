"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cekKeranjang } from "./actions";
import { CheckoutForm } from "./checkout-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { InfoBayarAmbil } from "@/components/toko/info-bayar-ambil";
import { Alert } from "@/components/ui/alert";
import { TokoEmpty, tautanTombol } from "@/components/toko/toko-empty";
import { QtyStepper } from "@/components/toko/qty-stepper";
import { useCart } from "@/lib/cart/cart-context";
import { cartClear, cartRemove, cartSetQty, cartUpdateSnapshot, getCartSnapshot } from "@/lib/cart/cart-storage";
import { formatRupiah } from "@/lib/format";
import type { InfoKeranjang, MasalahStok } from "@/lib/orders/types";
import { MAX_QTY_PER_ITEM } from "@/lib/toko-config";

type Status = "memuat" | "siap" | "gagal";

function Thumb({ url, nama }: { url: string | null; nama: string }) {
  if (!url) {
    return (
      <div
        aria-hidden
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-foto-kosong px-1 text-center text-[11px] leading-tight text-teks-sekunder"
      >
        Belum ada foto
      </div>
    );
  }
  return <Image src={url} alt={`Foto ${nama}`} width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl object-cover" />;
}

type Props = { alamat: string | null; jamAmbil: string | null };

export function KeranjangView(props: Props) {
  const [dikosongkan, setDikosongkan] = useState(false);
  return (
    <>
      {/* Live region permanen: selalu ter-render agar pengumuman terbaca pembaca layar. */}
      <p role="status" className="sr-only">
        {dikosongkan ? "Keranjang dikosongkan" : ""}
      </p>
      <KeranjangIsi {...props} dikosongkan={dikosongkan} setDikosongkan={setDikosongkan} />
    </>
  );
}

function KeranjangIsi({
  alamat,
  jamAmbil,
  dikosongkan,
  setDikosongkan,
}: Props & { dikosongkan: boolean; setDikosongkan: (v: boolean) => void }) {
  const { items, ready } = useCart();
  const [konfirmasiKosong, setKonfirmasiKosong] = useState(false);
  const kosongRef = useRef<HTMLDivElement>(null);
  const panjangSebelumnya = useRef(items.length);
  const kosongkanRef = useRef<HTMLButtonElement>(null);
  const [info, setInfo] = useState<Record<number, InfoKeranjang>>({});
  const [status, setStatus] = useState<Status>("memuat");
  const [pemberitahuan, setPemberitahuan] = useState<string[]>([]);
  const [masalah, setMasalah] = useState<Record<number, string>>({});
  const [terkirim, setTerkirim] = useState(false);
  const sudahMuat = useRef(false);

  const muat = useCallback(async () => {
    const sekarang = getCartSnapshot();
    if (sekarang.length === 0) {
      setStatus("siap");
      return;
    }
    setStatus("memuat");
    try {
      const hasil = await cekKeranjang(sekarang.map((i) => i.productId));
      const byId = new Map(hasil.map((h) => [h.id, h]));
      const catatan: string[] = [];
      for (const item of getCartSnapshot()) {
        const s = byId.get(item.productId);
        if (!s || !s.tersedia) continue;
        if (item.qty > s.maks) {
          cartSetQty(item.productId, s.maks);
          catatan.push(`Jumlah ${s.nama} diturunkan menjadi ${s.maks} sesuai stok yang tersedia.`);
        }
        if (item.hargaSaatDitambah !== s.harga) {
          catatan.push(
            `Harga ${s.nama} berubah dari ${formatRupiah(item.hargaSaatDitambah)} menjadi ${formatRupiah(s.harga)}.`,
          );
          cartUpdateSnapshot(item.productId, { nama: s.nama, hargaSaatDitambah: s.harga });
        }
      }
      setInfo(Object.fromEntries(hasil.map((h) => [h.id, h])));
      setPemberitahuan(catatan);
      // Buang pesan stok yang sudah teratasi (item dihapus, tidak tersedia, atau qty <= maks).
      setMasalah((lama) => {
        const sisa: Record<number, string> = {};
        for (const item of getCartSnapshot()) {
          const s = byId.get(item.productId);
          if (lama[item.productId] && s?.tersedia && item.qty > s.maks) sisa[item.productId] = lama[item.productId];
        }
        return sisa;
      });
      setStatus("siap");
    } catch {
      setStatus("gagal");
    }
  }, []);

  useEffect(() => {
    if (!ready || sudahMuat.current) return;
    sudahMuat.current = true;
    void muat();
  }, [ready, muat]);

  const onMasalah = useCallback(
    (daftar: MasalahStok[]) => {
      setMasalah(
        Object.fromEntries(
          daftar.map((m) => [
            m.productId,
            m.aktif && m.sisa > 0 ? `Stok tinggal ${m.sisa}` : "Tidak tersedia lagi",
          ]),
        ),
      );
      void muat();
    },
    [muat],
  );
  const onTerkirim = useCallback(() => setTerkirim(true), []);
  const onHargaBerubah = useCallback(() => {
    void muat();
  }, [muat]);

  // Setelah dikosongkan, pindahkan fokus ke pesan keranjang kosong; reset bila item bertambah lagi.
  useEffect(() => {
    if (items.length > panjangSebelumnya.current && dikosongkan) setDikosongkan(false);
    panjangSebelumnya.current = items.length;
  }, [items.length, dikosongkan, setDikosongkan]);

  useEffect(() => {
    if (dikosongkan && ready && items.length === 0) kosongRef.current?.focus();
  }, [dikosongkan, ready, items.length]);

  const baris = useMemo(
    () =>
      items.map((item) => {
        const s = info[item.productId];
        const tersedia = s ? s.tersedia : true; // sebelum dicek, anggap tersedia
        const harga = s?.tersedia ? s.harga : item.hargaSaatDitambah;
        return { item, s, tersedia, harga, nama: s?.nama || item.nama };
      }),
    [items, info],
  );

  if (terkirim) {
    return (
      <p role="status" className="text-teks">
        Pesanan terkirim, mengalihkan...
      </p>
    );
  }

  if (!ready) {
    return (
      <p role="status" className="text-teks-sekunder">
        Memuat keranjang...
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div ref={kosongRef} tabIndex={-1} className="outline-none">
        <TokoEmpty title="Keranjang masih kosong">
          <Link href="/" className={tautanTombol}>
            Lihat katalog
          </Link>
        </TokoEmpty>
      </div>
    );
  }

  const memuat = status === "memuat";
  const adaTidakTersedia = baris.some((b) => !b.tersedia);
  const total = baris.reduce((n, b) => (b.tersedia ? n + b.harga * b.item.qty : n), 0);
  const diblokir = status !== "siap" || adaTidakTersedia;

  return (
    <div className="space-y-5">
      {memuat ? (
        <p role="status" className="text-teks-sekunder">
          Memuat keranjang...
        </p>
      ) : null}
      {status === "gagal" ? (
        <Alert>
          Gagal memuat harga terbaru.{" "}
          <button type="button" onClick={() => void muat()} className="min-h-11 font-semibold underline">
            Coba lagi
          </button>
        </Alert>
      ) : null}
      {pemberitahuan.length > 0 ? (
        <Alert>
          <ul className="list-inside list-disc space-y-1">
            {pemberitahuan.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      ) : null}
      {adaTidakTersedia && status === "siap" ? (
        <Alert>Ada produk yang tidak tersedia. Hapus dari keranjang untuk melanjutkan.</Alert>
      ) : null}

      <ul className="space-y-3">
        {baris.map(({ item, s, tersedia, harga, nama }) => (
          <li key={item.productId} className="flex gap-3 rounded-[20px] border border-kartu bg-permukaan p-3">
            <Thumb url={s?.fotoUrl ?? null} nama={nama} />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="break-words font-semibold text-teks">{nama}</p>
                {tersedia ? (
                  <p className="text-sm text-teks-sekunder">
                    <span className="tabular-nums">{formatRupiah(harga)}</span>
                    {s?.sisaTampil != null ? ` · Tinggal ${s.sisaTampil}` : ""}
                  </p>
                ) : (
                  <p className="text-sm font-medium text-red-700">Tidak tersedia</p>
                )}
                {masalah[item.productId] && tersedia ? (
                  <p className="text-sm font-medium text-red-700">{masalah[item.productId]}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {tersedia ? (
                  <QtyStepper
                    nama={nama}
                    qty={item.qty}
                    maks={s?.maks ?? MAX_QTY_PER_ITEM}
                    onChange={(q) => cartSetQty(item.productId, q)}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => cartRemove(item.productId)}
                  aria-label={`Hapus ${nama} dari keranjang`}
                  className="min-h-11 rounded-xl px-3 text-sm font-medium text-red-800 underline"
                >
                  Hapus
                </button>
              </div>
              {tersedia ? (
                <p className="text-right text-sm font-semibold tabular-nums text-teks">{formatRupiah(harga * item.qty)}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <p className="flex items-center justify-between text-[17px] font-bold text-teks">
        <span>Total</span>
        <span className="tabular-nums">{formatRupiah(total)}</span>
      </p>

      <div>
        <button
          ref={kosongkanRef}
          type="button"
          onClick={() => setKonfirmasiKosong(true)}
          className="min-h-11 rounded-xl border border-red-700 px-4 text-sm font-medium text-red-800 transition-colors hover:bg-red-50"
        >
          Kosongkan keranjang
        </button>
        <ConfirmDialog
          open={konfirmasiKosong}
          title="Kosongkan keranjang?"
          description="Semua produk di keranjang akan dihapus."
          confirmLabel="Ya, kosongkan"
          returnFocusRef={kosongkanRef}
          onCancel={() => setKonfirmasiKosong(false)}
          onConfirm={() => {
            setKonfirmasiKosong(false);
            setDikosongkan(true);
            cartClear();
          }}
        />
      </div>

      <InfoBayarAmbil alamat={alamat} jamAmbil={jamAmbil} />

      <CheckoutForm
        items={items.map((i) => ({ productId: i.productId, qty: i.qty }))}
        totalDilihat={total}
        diblokir={diblokir}
        onMasalah={onMasalah}
        onHargaBerubah={onHargaBerubah}
        onTerkirim={onTerkirim}
      />
    </div>
  );
}
