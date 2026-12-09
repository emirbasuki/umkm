import { z } from "zod";
import { MAX_JENIS_ITEM, MAX_QTY_PER_ITEM } from "@/lib/toko-config";

const MAX_INT = 2147483647;

// Terima 08..., +62..., 62... dengan spasi/strip/titik/kurung; normalisasi ke 08...
export const noHpSchema = z
  .string()
  .trim()
  .min(1, "Nomor HP wajib diisi")
  .transform((v, ctx) => {
    const bersih = v.replace(/[\s\-.()]/g, "");
    let normal: string | null = null;
    if (/^\+62\d+$/.test(bersih)) normal = `0${bersih.slice(3)}`;
    else if (/^62\d+$/.test(bersih)) normal = `0${bersih.slice(2)}`;
    else if (/^0\d+$/.test(bersih)) normal = bersih;
    if (normal === null || !/^08\d{8,11}$/.test(normal)) {
      ctx.addIssue({ code: "custom", message: "Nomor HP seluler tidak valid. Contoh: 0812 3456 7890" });
      return z.NEVER;
    }
    return normal;
  });

const PESAN_ITEMS = "Isi keranjang tidak valid";

const itemMentah = z.object(
  {
    productId: z.number({ error: PESAN_ITEMS }).int(PESAN_ITEMS).min(1, PESAN_ITEMS).max(MAX_INT, PESAN_ITEMS),
    qty: z
    .number({ error: "Jumlah tidak valid" })
    .int("Jumlah tidak valid")
    .min(1, "Jumlah minimal 1")
    .max(MAX_QTY_PER_ITEM, `Jumlah maksimal ${MAX_QTY_PER_ITEM} per produk`),
  },
  { error: PESAN_ITEMS },
);

export const itemsSchema = z
  .string({ error: PESAN_ITEMS })
  .transform((s, ctx) => {
    try {
      return JSON.parse(s) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Isi keranjang tidak valid" });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(itemMentah, { error: PESAN_ITEMS })
      .min(1, "Keranjang masih kosong")
      .max(MAX_JENIS_ITEM * 2, PESAN_ITEMS),
  )
  .transform((arr) => {
    const gabung = new Map<number, number>();
    for (const { productId, qty } of arr) {
      gabung.set(productId, (gabung.get(productId) ?? 0) + qty);
    }
    return [...gabung.entries()]
      .map(([productId, qty]) => ({ productId, qty }))
      .sort((a, b) => a.productId - b.productId);
  })
  .pipe(
    z
      .array(
        z.object(
          {
            productId: z.number({ error: PESAN_ITEMS }),
            qty: z.number({ error: PESAN_ITEMS }).max(MAX_QTY_PER_ITEM, `Jumlah maksimal ${MAX_QTY_PER_ITEM} per produk`),
          },
          { error: PESAN_ITEMS },
        ),
        { error: PESAN_ITEMS },
      )
      .max(MAX_JENIS_ITEM, `Maksimal ${MAX_JENIS_ITEM} jenis produk per pesanan`),
  );

const totalDilihatSchema = z
  .string({ error: "Total tidak valid" })
  .regex(/^\d+$/, "Total tidak valid")
  .transform(Number)
  .pipe(
    z
      .number({ error: "Total tidak valid" })
      .int("Total tidak valid")
      .min(0, "Total tidak valid")
      .max(Number.MAX_SAFE_INTEGER, "Total tidak valid"),
  );

const namaSchema = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 karakter")
  .max(60, "Nama maksimal 60 karakter")
  .refine((v) => !/[\p{Cc}\p{Cf}]/u.test(v), "Nama mengandung karakter yang tidak diizinkan");

const catatanSchema = z
  .string()
  .trim()
  .max(300, "Catatan maksimal 300 karakter")
  .transform((v) => (v === "" ? null : v));

export const checkoutSchema = z.object({
  nama: namaSchema,
  noHp: noHpSchema,
  catatan: catatanSchema,
  items: itemsSchema,
  totalDilihat: totalDilihatSchema,
});

export function parseCheckoutForm(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  return checkoutSchema.safeParse({
    nama: get("nama"),
    noHp: get("noHp"),
    catatan: get("catatan"),
    items: get("items"),
    totalDilihat: get("totalDilihat"),
  });
}

// Untuk cekKeranjang: id unik, maks 50.
export const idsSchema = z
  .array(z.number().int().min(1).max(MAX_INT))
  .max(50)
  .refine((a) => new Set(a).size === a.length, "ID duplikat");
