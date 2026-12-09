import { z } from "zod";
import { idSchema } from "./common";
import { teksOpsional } from "./teks";

export const MAX_HARGA = 100_000_000;
export const MAX_STOK = 100_000;
export const MAX_DESKRIPSI = 150;

// Sengaja tidak memakai z.coerce.number(): "" -> 0 dan "1e3" lolos.
function angkaBulat(max: number) {
  return z
    .string()
    .trim()
    .min(1, "Wajib diisi")
    .regex(/^\d+$/, "Harus angka bulat tanpa titik/koma")
    .transform(Number)
    .pipe(
      z
        .number()
        .int("Harus angka bulat tanpa titik/koma")
        .min(0, "Tidak boleh negatif")
        .max(max, `Maksimal ${max.toLocaleString("id-ID")}`),
    );
}

export const produkSchema = z.object({
  nama: z.string().trim().min(1, "Nama produk wajib diisi").max(100, "Nama produk maksimal 100 karakter"),
  categoryId: idSchema,
  deskripsi: teksOpsional(MAX_DESKRIPSI, `Deskripsi maksimal ${MAX_DESKRIPSI} karakter`, true),
  harga: angkaBulat(MAX_HARGA),
  stok: angkaBulat(MAX_STOK),
});

export function parseProdukForm(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return {
    parsed: produkSchema.safeParse({
      nama: get("nama"),
      categoryId: get("categoryId"),
      deskripsi: get("deskripsi"),
      harga: get("harga"),
      stok: get("stok"),
    }),
    aktif: formData.get("aktif") === "on",
    hapusFoto: formData.get("hapusFoto") === "on",
  };
}
