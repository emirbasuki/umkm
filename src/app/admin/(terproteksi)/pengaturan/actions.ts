"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { type ActionState, formValues, zodFieldErrors } from "@/lib/action-state";
import { hapusFotoBestEffort, uploadGambar } from "@/lib/storage/upload";
import {
  INFO_TOKO_FIELDS,
  aksenSchema,
  jenisGambarSchema,
  parseInfoTokoForm,
} from "@/lib/validation/pengaturan";

// Toko (layout publik) membaca pengaturan di setiap halaman: segarkan semuanya.
function refresh() {
  revalidatePath("/", "layout");
}

export async function simpanInfoToko(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const values = formValues(formData, [...INFO_TOKO_FIELDS]);
  const parsed = parseInfoTokoForm(formData);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  await prisma.pengaturanToko.upsert({
    where: { id: 1 },
    create: { id: 1, ...parsed.data },
    update: parsed.data,
  });
  refresh();
  // Tampilkan nilai yang sudah dinormalisasi (mis. nomor WhatsApp 62...).
  const tersimpan: Record<string, string> = {};
  for (const k of INFO_TOKO_FIELDS) tersimpan[k] = parsed.data[k] ?? "";
  return { ok: true, message: "Pengaturan disimpan.", values: tersimpan };
}

export async function simpanTema(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = aksenSchema.safeParse({ warnaAksen: formData.get("warnaAksen") });
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  await prisma.pengaturanToko.upsert({
    where: { id: 1 },
    create: { id: 1, warnaAksen: parsed.data.warnaAksen },
    update: { warnaAksen: parsed.data.warnaAksen },
  });
  refresh();
  return { ok: true, message: "Warna aksen disimpan." };
}

const LABEL = { logo: "Logo", banner: "Banner", qris: "Gambar QRIS" } as const;
// Nama kolom tetap (bukan input pengguna), dipakai di SELECT ... FOR UPDATE.
const KOLOM_SQL = { logo: "logo_url", banner: "banner_url", qris: "qris_url" } as const;

// Baca URL lama dan tulis URL baru dalam satu transaksi (baris dikunci FOR UPDATE), sehingga
// dua permintaan bersamaan tidak membaca URL lama yang sama. Mengembalikan URL lama.
async function gantiUrl(jenis: keyof typeof KOLOM_SQL, url: string | null): Promise<string | null> {
  const data =
    jenis === "logo" ? { logoUrl: url } : jenis === "banner" ? { bannerUrl: url } : { qrisUrl: url };
  return prisma.$transaction(async (tx) => {
    await tx.pengaturanToko.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
    const rows = await tx.$queryRaw<{ url: string | null }[]>(
      Prisma.sql`SELECT ${Prisma.raw(KOLOM_SQL[jenis])} AS url FROM pengaturan_toko WHERE id = 1 FOR UPDATE`,
    );
    await tx.pengaturanToko.update({ where: { id: 1 }, data });
    return rows[0]?.url ?? null;
  }, { maxWait: 10_000, timeout: 10_000 }); // permintaan bersamaan antre pada kunci baris
}

// Satu action untuk unggah dan hapus (field `aksi`): satu useActionState per form, dan
// tetap berfungsi tanpa JavaScript.
// Urutan aman: unggah baru -> simpan URL di DB (gagal: hapus yang baru) -> hapus lama (best-effort).
export async function kelolaGambar(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const jenis = jenisGambarSchema.safeParse(formData.get("jenis"));
  if (!jenis.success) return { message: "Jenis gambar tidak dikenal." };

  if (formData.get("aksi") === "hapus") {
    const lama = await gantiUrl(jenis.data, null);
    await hapusFotoBestEffort(lama);
    refresh();
    return { ok: true, message: `${LABEL[jenis.data]} dihapus.` };
  }

  const file = formData.get("gambar");
  if (!(file instanceof File) || file.size === 0) {
    return { fieldErrors: { gambar: ["Pilih file gambar terlebih dahulu."] } };
  }
  const hasil = await uploadGambar(file, jenis.data);
  if ("error" in hasil) return { fieldErrors: { gambar: [hasil.error] } };

  let lama: string | null;
  try {
    lama = await gantiUrl(jenis.data, hasil.url);
  } catch (e) {
    await hapusFotoBestEffort(hasil.url);
    throw e;
  }
  await hapusFotoBestEffort(lama);
  refresh();
  return { ok: true, message: `${LABEL[jenis.data]} diperbarui.` };
}
