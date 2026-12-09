"use server";

import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { formValues, zodFieldErrors } from "@/lib/action-state";
import { getClientIp } from "@/lib/client-ip";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createOrder } from "@/lib/orders/create-order";
import type { CheckoutState, InfoKeranjang, MasalahStok } from "@/lib/orders/types";
import { idsSchema, parseCheckoutForm } from "@/lib/validation/checkout";
import {
  BATAS_STOK_TAMPIL,
  CHECKOUT_LIMIT,
  CHECKOUT_WINDOW_SEC,
  MAX_QTY_PER_ITEM,
} from "@/lib/toko-config";

const PESAN_UMUM = "Terjadi kesalahan. Coba lagi sebentar lagi.";
const PESAN_RAMAI = "Sedang ramai, coba lagi sebentar.";
const PESAN_HARGA = "Harga berubah, periksa kembali keranjang Anda";

// Dipanggil klien untuk menyegarkan harga/stok keranjang. Hanya data publik.
export async function cekKeranjang(ids: number[]): Promise<InfoKeranjang[]> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success || parsed.data.length === 0) return [];
  const rows = await prisma.product.findMany({
    where: { id: { in: parsed.data } },
    select: { id: true, nama: true, harga: true, stok: true, aktif: true, fotoUrl: true },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return parsed.data.map((id) => {
    const r = byId.get(id);
    if (!r) return { id, nama: "", harga: 0, fotoUrl: null, tersedia: false, maks: 0, sisaTampil: null };
    const tersedia = r.aktif && r.stok > 0;
    // Produk tidak tersedia: jangan bocorkan nama/harga/foto; UI memakai nama keranjang lokal.
    if (!tersedia) return { id, nama: "", harga: 0, fotoUrl: null, tersedia: false, maks: 0, sisaTampil: null };
    return {
      id,
      nama: r.nama,
      harga: r.harga,
      fotoUrl: r.fotoUrl,
      tersedia,
      maks: tersedia ? Math.min(r.stok, MAX_QTY_PER_ITEM) : 0,
      sisaTampil: tersedia && r.stok <= BATAS_STOK_TAMPIL ? r.stok : null,
    };
  });
}

function pesanStok(masalah: MasalahStok[]): string {
  const bagian = masalah.map((m) =>
    m.aktif && m.sisa > 0 ? `Stok ${m.nama} tinggal ${m.sisa}.` : `${m.nama} sudah tidak tersedia.`,
  );
  return `${bagian.join(" ")} Silakan periksa kembali keranjang Anda.`;
}

function isKnown(e: unknown, code: string): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}

export async function checkoutAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const values = formValues(formData, ["nama", "noHp", "catatan"]);
  const parsed = parseCheckoutForm(formData);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    // items/totalDilihat bukan field yang terlihat; tampilkan sebagai pesan umum.
    const message = fieldErrors.items?.[0] ?? (fieldErrors.totalDilihat ? "Isi keranjang tidak valid" : undefined);
    return { fieldErrors, values, message };
  }

  try {
    const ip = getClientIp(await headers());
    const limit = await consumeRateLimit(`checkout:ip:${ip}`, {
      limit: CHECKOUT_LIMIT,
      windowSec: CHECKOUT_WINDOW_SEC,
    });
    if (!limit.allowed) {
      const menit = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
      return { message: `Terlalu banyak pesanan dari jaringan ini. Coba lagi dalam ${menit} menit.`, values };
    }

    const hasil = await createOrder(parsed.data);
    if (hasil.ok) return { ok: true, kode: hasil.kode };

    switch (hasil.alasan) {
      case "STOK":
        return { message: pesanStok(hasil.masalah), masalah: hasil.masalah, values };
      case "HARGA_BERUBAH":
        return { message: PESAN_HARGA, hargaBerubah: true, values };
      case "TOTAL_TERLALU_BESAR":
        return { message: "Total pesanan terlalu besar. Kurangi jumlah barang di keranjang.", values };
      default:
        return { message: PESAN_RAMAI, values };
    }
  } catch (e) {
    if (isKnown(e, "P2024") || isKnown(e, "P2028")) return { message: PESAN_RAMAI, values };
    console.error("Checkout gagal:", e);
    return { message: PESAN_UMUM, values };
  }
}
