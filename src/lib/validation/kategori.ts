import { z } from "zod";
import { SLUG_MAX, SLUG_REGEX } from "@/lib/slug";

export const kategoriSchema = z.object({
  nama: z.string().trim().min(1, "Nama kategori wajib diisi").max(60, "Nama kategori maksimal 60 karakter"),
});

export const kategoriSlugSchema = z.string().max(SLUG_MAX).regex(SLUG_REGEX);
