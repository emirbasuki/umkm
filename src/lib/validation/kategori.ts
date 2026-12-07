import { z } from "zod";

export const kategoriSchema = z.object({
  nama: z.string().trim().min(1, "Nama kategori wajib diisi").max(60, "Nama kategori maksimal 60 karakter"),
});
