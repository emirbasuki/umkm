// Nilai bawaan bila pengaturan belum diisi (atau DB gagal dibaca). Modul murni.
import { AKSEN_DEFAULT } from "./tema";

export const NAMA_TOKO_DEFAULT = "Toko Kami";

export const TEKS_SETELAH_PESAN_DEFAULT =
  "Pesanan Anda sudah kami terima. Simpan kode pesanan ini untuk mengecek status.";

export type Pengaturan = {
  namaToko: string | null;
  alamatAmbil: string | null;
  jamAmbil: string | null;
  whatsapp: string | null;
  bankNama: string | null;
  bankNoRekening: string | null;
  bankAtasNama: string | null;
  qrisUrl: string | null;
  teksSetelahPesan: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  warnaAksen: string;
};

export const PENGATURAN_DEFAULT: Pengaturan = {
  namaToko: null,
  alamatAmbil: null,
  jamAmbil: null,
  whatsapp: null,
  bankNama: null,
  bankNoRekening: null,
  bankAtasNama: null,
  qrisUrl: null,
  teksSetelahPesan: null,
  logoUrl: null,
  bannerUrl: null,
  warnaAksen: AKSEN_DEFAULT,
};

export function namaTokoEfektif(p: Pick<Pengaturan, "namaToko">): string {
  return p.namaToko?.trim() || NAMA_TOKO_DEFAULT;
}
