import { z } from "zod";
import { KEY_AKSEN } from "@/lib/pengaturan/tema";
import { bersihkanTeks, teksOpsional } from "./teks";

export const MAX_NAMA_TOKO = 60;
export const MAX_ALAMAT = 200;
export const MAX_JAM = 100;
export const MAX_BANK_NAMA = 50;
export const MAX_ATAS_NAMA = 100;
export const MAX_TEKS_SETELAH_PESAN = 500;

// "0812-3456 789", "+62 812...", "(0812) ..." -> "62812..." ; kosong -> null.
export function normalisasiWhatsapp(raw: string): string {
  const d = bersihkanTeks(raw, false).replace(/[\s\-().+]/g, "");
  return d.startsWith("0") ? `62${d.slice(1)}` : d;
}

const whatsappSchema = z
  .string()
  .transform(normalisasiWhatsapp)
  .pipe(
    z.string().refine((v) => v === "" || /^62\d{8,13}$/.test(v), {
      message: "Nomor WhatsApp tidak valid. Contoh: 081234567890 (10 sampai 15 digit)",
    }),
  )
  .transform((v): string | null => (v === "" ? null : v));

const rekeningSchema = z
  .string()
  .transform((s) => bersihkanTeks(s, false).replace(/[\s-]/g, ""))
  .pipe(z.string().refine((v) => v === "" || /^\d{6,20}$/.test(v), { message: "Nomor rekening harus 6 sampai 20 angka" }))
  .transform((v): string | null => (v === "" ? null : v));

export const infoTokoSchema = z
  .object({
    namaToko: z
      .string()
      .transform((s) => bersihkanTeks(s, false))
      .pipe(
        z
          .string()
          .min(1, "Nama toko wajib diisi")
          .max(MAX_NAMA_TOKO, `Nama toko maksimal ${MAX_NAMA_TOKO} karakter`),
      ),
    alamatAmbil: teksOpsional(MAX_ALAMAT, `Alamat maksimal ${MAX_ALAMAT} karakter`),
    jamAmbil: teksOpsional(MAX_JAM, `Jam ambil maksimal ${MAX_JAM} karakter`),
    whatsapp: whatsappSchema,
    bankNama: teksOpsional(MAX_BANK_NAMA, `Nama bank maksimal ${MAX_BANK_NAMA} karakter`),
    bankNoRekening: rekeningSchema,
    bankAtasNama: teksOpsional(MAX_ATAS_NAMA, `Atas nama maksimal ${MAX_ATAS_NAMA} karakter`),
    teksSetelahPesan: teksOpsional(
      MAX_TEKS_SETELAH_PESAN,
      `Teks maksimal ${MAX_TEKS_SETELAH_PESAN} karakter`,
      true,
    ),
  })
  .superRefine((d, ctx) => {
    // Info rekening: isi semuanya atau kosongkan semuanya.
    const terisi = [d.bankNama, d.bankNoRekening, d.bankAtasNama].filter((v) => v !== null).length;
    if (terisi === 0 || terisi === 3) return;
    const pesan = "Lengkapi nama bank, nomor rekening, dan atas nama, atau kosongkan ketiganya";
    if (d.bankNama === null) ctx.addIssue({ code: "custom", path: ["bankNama"], message: pesan });
    if (d.bankNoRekening === null) ctx.addIssue({ code: "custom", path: ["bankNoRekening"], message: pesan });
    if (d.bankAtasNama === null) ctx.addIssue({ code: "custom", path: ["bankAtasNama"], message: pesan });
  });

export type InfoTokoInput = z.infer<typeof infoTokoSchema>;

export const INFO_TOKO_FIELDS = [
  "namaToko",
  "alamatAmbil",
  "jamAmbil",
  "whatsapp",
  "bankNama",
  "bankNoRekening",
  "bankAtasNama",
  "teksSetelahPesan",
] as const;

export function parseInfoTokoForm(formData: FormData) {
  const obj: Record<string, string> = {};
  for (const k of INFO_TOKO_FIELDS) {
    const v = formData.get(k);
    obj[k] = typeof v === "string" ? v : "";
  }
  return infoTokoSchema.safeParse(obj);
}

export const aksenSchema = z.object({
  warnaAksen: z.enum(KEY_AKSEN, { error: "Pilih salah satu warna aksen" }),
});

export const JENIS_GAMBAR_PENGATURAN = ["logo", "banner", "qris"] as const;
export const jenisGambarSchema = z.enum(JENIS_GAMBAR_PENGATURAN);
export type JenisGambarPengaturan = (typeof JENIS_GAMBAR_PENGATURAN)[number];
