// Sengaja tanpa "server-only" agar bisa dipanggil dari skrip uji (tsx).
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { generateOrderCode } from "@/lib/order-code";
import type { MasalahStok } from "./types";

export type { MasalahStok };

const MAX_INT = 2147483647;
const MAX_PERCOBAAN_KODE = 3;

export type CreateOrderInput = {
  nama: string;
  noHp: string;
  catatan: string | null;
  items: { productId: number; qty: number }[];
  totalDilihat?: number;
};

export type CreateOrderResult =
  | { ok: true; kode: string }
  | { ok: false; alasan: "STOK"; masalah: MasalahStok[] }
  | { ok: false; alasan: "HARGA_BERUBAH" }
  | { ok: false; alasan: "TOTAL_TERLALU_BESAR" | "KODE_GAGAL" };

class StokError extends Error {
  constructor(readonly productIds: number[]) {
    super("Stok tidak cukup");
  }
}
class HargaBerubahError extends Error {}
class TotalTerlalubesarError extends Error {}

function isKodeBentrok(e: unknown): boolean {
  if (!(e instanceof Prisma.PrismaClientKnownRequestError) || e.code !== "P2002") return false;
  const target = e.meta?.target;
  if (Array.isArray(target)) return target.includes("kode");
  if (typeof target === "string") return target.includes("kode");
  return true; // satu-satunya unique saat membuat order adalah kode
}

async function ambilMasalah(productIds: number[]): Promise<MasalahStok[]> {
  const rows = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, nama: true, stok: true, aktif: true },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return productIds.map((id) => {
    const r = byId.get(id);
    if (!r) return { productId: id, nama: "Produk", sisa: 0, aktif: false };
    return { productId: id, nama: r.nama, sisa: Math.max(0, r.stok), aktif: r.aktif };
  });
}

export async function createOrder(
  input: CreateOrderInput,
  opts?: { generateCode?: () => string },
): Promise<CreateOrderResult> {
  const generateCode = opts?.generateCode ?? generateOrderCode;
  // Urutan productId konsisten mencegah deadlock antar transaksi paralel.
  const items = [...input.items].sort((a, b) => a.productId - b.productId);

  for (let percobaan = 0; percobaan < MAX_PERCOBAAN_KODE; percobaan++) {
    const kode = generateCode();
    try {
      await prisma.$transaction(
        async (tx) => {
          const gagal: number[] = [];
          for (const it of items) {
            const { count } = await tx.product.updateMany({
              where: { id: it.productId, aktif: true, stok: { gte: it.qty } },
              data: { stok: { decrement: it.qty } },
            });
            if (count === 0) gagal.push(it.productId);
          }
          if (gagal.length > 0) throw new StokError(gagal);

          const produk = await tx.product.findMany({
            where: { id: { in: items.map((i) => i.productId) } },
            select: { id: true, harga: true },
          });
          const harga = new Map(produk.map((p) => [p.id, p.harga]));
          let total = 0;
          const rows = items.map((it) => {
            const h = harga.get(it.productId);
            if (h === undefined) throw new Error(`Produk ${it.productId} tidak ditemukan`);
            total += h * it.qty;
            return { productId: it.productId, qty: it.qty, hargaSatuan: h };
          });
          if (total > MAX_INT) throw new TotalTerlalubesarError();
          if (input.totalDilihat !== undefined && input.totalDilihat !== total) {
            throw new HargaBerubahError();
          }

          await tx.order.create({
            data: {
              kode,
              namaPembeli: input.nama,
              noHp: input.noHp,
              catatan: input.catatan,
              total,
              items: { create: rows },
            },
            select: { id: true },
          });
        },
        { maxWait: 5000, timeout: 10000 },
      );
      return { ok: true, kode };
    } catch (e) {
      if (e instanceof StokError) {
        return { ok: false, alasan: "STOK", masalah: await ambilMasalah(e.productIds) };
      }
      if (e instanceof HargaBerubahError) return { ok: false, alasan: "HARGA_BERUBAH" };
      if (e instanceof TotalTerlalubesarError) return { ok: false, alasan: "TOTAL_TERLALU_BESAR" };
      if (isKodeBentrok(e)) continue; // ulangi seluruh transaksi dengan kode baru
      throw e; // termasuk P2024 (pool timeout); action yang memetakan
    }
  }
  return { ok: false, alasan: "KODE_GAGAL" };
}
