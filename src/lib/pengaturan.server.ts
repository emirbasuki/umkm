import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { PENGATURAN_DEFAULT, type Pengaturan } from "@/lib/pengaturan/defaults";
import { isKeyAksen } from "@/lib/pengaturan/tema";

const SELECT = {
  namaToko: true,
  alamatAmbil: true,
  jamAmbil: true,
  whatsapp: true,
  bankNama: true,
  bankNoRekening: true,
  bankAtasNama: true,
  qrisUrl: true,
  teksSetelahPesan: true,
  logoUrl: true,
  bannerUrl: true,
  warnaAksen: true,
} as const;

// Tanpa fallback: error DB dilempar. Untuk halaman admin, agar form tidak tampil kosong
// lalu menimpa data. Baris belum ada = nilai bawaan (kondisi sah).
export const getPengaturanAdmin = cache(async (): Promise<Pengaturan> => {
  await connection();
  const row = await prisma.pengaturanToko.findUnique({ where: { id: 1 }, select: SELECT });
  if (!row) return PENGATURAN_DEFAULT;
  return { ...row, warnaAksen: isKeyAksen(row.warnaAksen) ? row.warnaAksen : PENGATURAN_DEFAULT.warnaAksen };
});

// Dibaca saat request (bukan saat build). Di-cache per request lewat React cache.
// Khusus toko publik: jika DB gagal, jatuh ke nilai bawaan agar toko tetap tampil.
export const getPengaturan = cache(async (): Promise<Pengaturan> => {
  // Di luar try: sinyal dynamic dari Next tidak boleh tertangkap dan dianggap error DB.
  await connection();
  try {
    return await getPengaturanAdmin();
  } catch (e) {
    console.error("Gagal membaca pengaturan toko:", e);
    return PENGATURAN_DEFAULT;
  }
});

// Bagian wajib untuk toko berjalan baik; dipakai alert checklist di dashboard admin.
export type ItemChecklist = { key: string; label: string };

export function pengaturanBelumLengkap(p: Pengaturan): ItemChecklist[] {
  const out: ItemChecklist[] = [];
  if (!p.namaToko?.trim()) out.push({ key: "namaToko", label: "Nama toko" });
  if (!p.alamatAmbil) out.push({ key: "alamatAmbil", label: "Alamat pengambilan" });
  if (!p.jamAmbil) out.push({ key: "jamAmbil", label: "Jam ambil" });
  if (!p.whatsapp) out.push({ key: "whatsapp", label: "Nomor WhatsApp" });
  if (!(p.bankNama && p.bankNoRekening && p.bankAtasNama) && !p.qrisUrl) {
    out.push({ key: "pembayaran", label: "Info pembayaran (rekening bank atau QRIS)" });
  }
  return out;
}
