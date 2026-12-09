import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRupiah, formatTanggalWaktu } from "@/lib/format";
import { maskHp, maskNama } from "@/lib/mask";
import { TEKS_SETELAH_PESAN_DEFAULT } from "@/lib/pengaturan/defaults";
import { getPengaturan } from "@/lib/pengaturan.server";
import { kodeSchema } from "@/lib/validation/order-code";
import { SalinKode, SalinRekening } from "./salin-kode";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Status pesanan",
  robots: { index: false, follow: false },
};

const LABEL_STATUS = {
  BARU: "Pesanan diterima",
  DIPROSES: "Sedang disiapkan",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
} as const;

const kartu = "rounded-[20px] border border-kartu bg-permukaan p-4";
const tombolWa =
  "flex min-h-[52px] items-center justify-center rounded-[14px] bg-aksen px-4 text-center text-base font-semibold text-white transition-colors hover:bg-aksen-hover";

export default async function PesananPage({ params }: { params: Promise<{ kode: string }> }) {
  const { kode: kodeRaw } = await params;
  const kodeParsed = kodeSchema.safeParse(kodeRaw);
  if (!kodeParsed.success) notFound();

  const order = await prisma.order.findUnique({
    where: { kode: kodeParsed.data },
    select: {
      kode: true,
      namaPembeli: true,
      noHp: true,
      status: true,
      total: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: { qty: true, hargaSatuan: true, product: { select: { nama: true } } },
      },
    },
  });
  if (!order) notFound();

  const p = await getPengaturan();
  const wa = p.whatsapp;
  const belumLunas = order.status === "BARU" || order.status === "DIPROSES";
  const adaBank = !!(p.bankNama && p.bankNoRekening && p.bankAtasNama);
  const adaCaraBayar = belumLunas && (adaBank || !!p.qrisUrl);
  // Data pribadi disamarkan di server; nilai asli tidak dikirim ke klien.
  const nama = maskNama(order.namaPembeli);
  const hp = maskHp(order.noHp);
  const linkBukti = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`Halo, saya kirim bukti bayar untuk pesanan ${order.kode}`)}`
    : null;
  const waProps = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 pb-4">
      <h1 className="sr-only">Status pesanan {order.kode}</h1>

      <section className="flex flex-col gap-1.5">
        <p className="mb-1.5 inline-flex min-h-8 w-fit items-center rounded-full bg-pil px-3 text-[13px] font-semibold text-pil-teks">
          {LABEL_STATUS[order.status]}
        </p>
        <p className="text-sm text-teks-sekunder">{belumLunas ? "Total yang dibayar" : "Total pesanan"}</p>
        <p className="break-words font-judul text-[44px] font-bold min-[400px]:text-[52px] leading-none tracking-[-0.02em] tabular-nums">
          {formatRupiah(order.total)}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[14px] border border-kartu bg-permukaan py-2.5 pl-3.5 pr-2.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-teks-sekunder">Kode pesanan</span>
            <span className="break-all text-xl font-bold tracking-[0.08em]">{order.kode}</span>
          </div>
          <SalinKode kode={order.kode} />
        </div>
        <p className="text-[13px] leading-snug text-teks-sekunder">
          Simpan kode atau tautan halaman ini untuk mengecek status nanti.
        </p>
      </section>

      <p className="whitespace-pre-line break-words text-[15px] leading-normal text-teks">
        {belumLunas
          ? (p.teksSetelahPesan ?? TEKS_SETELAH_PESAN_DEFAULT)
          : order.status === "SELESAI"
            ? "Pesanan sudah selesai. Terima kasih."
            : "Pesanan ini dibatalkan."}
      </p>

      {adaCaraBayar ? (
        <section aria-labelledby="cara-bayar" className={`${kartu} flex flex-col gap-3.5 break-words`}>
          <h2 id="cara-bayar" className="text-[17px] font-bold">
            Cara bayar
          </h2>
          {adaBank ? (
            <div className="flex flex-col gap-1">
              <p className="text-[13px] font-semibold text-teks-sekunder">Transfer bank</p>
              <p className="text-[15px]">
                {p.bankNama} a.n. {p.bankAtasNama}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1">
                <span className="min-w-0 break-all text-[22px] font-bold tracking-[0.04em] tabular-nums">
                  {p.bankNoRekening}
                </span>
                <SalinRekening noRekening={p.bankNoRekening ?? ""} />
              </div>
            </div>
          ) : null}
          {adaBank && p.qrisUrl ? <div className="border-t border-dashed border-garis" /> : null}
          {p.qrisUrl ? (
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-semibold text-teks-sekunder">{adaBank ? "Atau scan QRIS" : "Scan QRIS"}</p>
              <Image
                src={p.qrisUrl}
                alt="Kode QRIS toko"
                width={320}
                height={320}
                unoptimized
                className="h-auto w-56 max-w-full self-center rounded-[14px] border border-kartu bg-white"
              />
            </div>
          ) : null}
          {linkBukti ? (
            <a href={linkBukti} {...waProps} className={tombolWa}>
              Kirim bukti bayar via WhatsApp
            </a>
          ) : null}
        </section>
      ) : null}

      {!adaCaraBayar && belumLunas && linkBukti ? (
        <a href={linkBukti} {...waProps} className={tombolWa}>
          Kirim bukti bayar via WhatsApp
        </a>
      ) : null}

      {p.alamatAmbil || p.jamAmbil ? (
        <section aria-labelledby="pengambilan" className={`${kartu} flex flex-col gap-1.5 break-words`}>
          <h2 id="pengambilan" className="mb-0.5 text-[17px] font-bold">
            Pengambilan
          </h2>
          <p className="text-[15px] leading-normal">
            {p.alamatAmbil ? `Ambil sendiri di ${p.alamatAmbil}` : "Pesanan diambil sendiri."}
          </p>
          {p.jamAmbil ? <p className="text-[15px] text-teks-sekunder">Jam ambil: {p.jamAmbil}</p> : null}
          {belumLunas && wa ? (
            <p className="mt-1.5 text-[13px] leading-snug text-teks-sekunder">
              Admin akan konfirmasi lewat WhatsApp setelah pembayaran diterima.
            </p>
          ) : null}
        </section>
      ) : null}

      {!belumLunas && wa ? (
        <a
          href={`https://wa.me/${wa}`}
          {...waProps}
          className="flex min-h-[52px] items-center justify-center rounded-[14px] border border-batas-input bg-permukaan px-4 text-base font-semibold text-teks transition-colors hover:bg-latar"
        >
          Hubungi toko via WhatsApp
        </a>
      ) : null}

      <section aria-labelledby="rincian" className="flex flex-col gap-2.5">
        <h2 id="rincian" className="text-[17px] font-bold">
          Rincian
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-1 text-sm">
          <dt className="text-teks-sekunder">Nama</dt>
          <dd>{nama}</dd>
          <dt className="text-teks-sekunder">Nomor HP</dt>
          <dd>{hp}</dd>
          <dt className="text-teks-sekunder">Waktu pesan</dt>
          <dd>{formatTanggalWaktu(order.createdAt)}</dd>
        </dl>
        <ul className="divide-y divide-kartu rounded-2xl border border-kartu bg-permukaan">
          {order.items.map((it, idx) => (
            <li key={idx} className="flex items-start justify-between gap-3 px-3.5 py-3 text-sm">
              <div className="min-w-0">
                <p className="break-words font-semibold">{it.product.nama}</p>
                <p className="text-teks-sekunder tabular-nums">
                  {it.qty} &times; {formatRupiah(it.hargaSatuan)}
                </p>
              </div>
              <p className="shrink-0 font-semibold tabular-nums">{formatRupiah(it.qty * it.hargaSatuan)}</p>
            </li>
          ))}
        </ul>
        <p className="flex items-center justify-between text-[17px] font-bold">
          <span>Total</span>
          <span className="tabular-nums">{formatRupiah(order.total)}</span>
        </p>
      </section>

      {/* Ke katalog, bukan history.back(): setelah checkout halaman sebelumnya adalah keranjang kosong. */}
      <Link
        href="/"
        className="mt-1 flex min-h-[52px] w-full items-center justify-center rounded-[14px] bg-teks px-4 text-base font-semibold text-permukaan transition-colors hover:bg-teks-hover"
      >
        Kembali ke katalog
      </Link>
    </div>
  );
}
