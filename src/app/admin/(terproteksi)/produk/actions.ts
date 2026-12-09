"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { type ActionState, formValues, zodFieldErrors } from "@/lib/action-state";
import { idSchema } from "@/lib/validation/common";
import { parseProdukForm } from "@/lib/validation/produk";
import { hapusFotoBestEffort, uploadFotoJikaAda } from "@/lib/storage/upload";

const FIELDS = ["nama", "categoryId", "deskripsi", "harga", "stok", "aktif"];
const NAMA_DUPLIKAT = "Produk dengan nama ini sudah ada di kategori tersebut.";
const KATEGORI_TIDAK_ADA = "Kategori tidak ditemukan.";

function formStateValues(formData: FormData) {
  const values = formValues(formData, FIELDS);
  // checkbox: simpan sebagai "on" atau kosong agar bisa diisi ulang
  values.aktif = formData.get("aktif") === "on" ? "on" : "";
  return values;
}

function refresh() {
  revalidatePath("/admin/produk");
}

function isKnown(e: unknown, code: string): e is Prisma.PrismaClientKnownRequestError {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;
}

export async function createProduk(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const values = formStateValues(formData);
  const { parsed, aktif } = parseProdukForm(formData);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  const foto = await uploadFotoJikaAda(formData);
  if ("error" in foto) return { fieldErrors: { foto: [foto.error] }, values };

  try {
    await prisma.product.create({
      data: { ...parsed.data, aktif, fotoUrl: foto.url },
    });
  } catch (e) {
    await hapusFotoBestEffort(foto.url);
    if (isKnown(e, "P2002")) return { fieldErrors: { nama: [NAMA_DUPLIKAT] }, values };
    if (isKnown(e, "P2003")) return { fieldErrors: { categoryId: [KATEGORI_TIDAK_ADA] }, values };
    throw e;
  }
  refresh();
  redirect("/admin/produk");
}

export async function updateProduk(
  id: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const values = formStateValues(formData);
  const idParsed = idSchema.safeParse(String(id));
  if (!idParsed.success) return { message: "Data tidak ditemukan.", values };
  const { parsed, aktif, hapusFoto } = parseProdukForm(formData);
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  const lama = await prisma.product.findUnique({
    where: { id: idParsed.data },
    select: { fotoUrl: true },
  });
  if (!lama) return { message: "Data tidak ditemukan.", values };

  const foto = await uploadFotoJikaAda(formData);
  if ("error" in foto) return { fieldErrors: { foto: [foto.error] }, values };

  const fotoUrl = foto.url ?? (hapusFoto ? null : lama.fotoUrl);
  try {
    await prisma.product.update({
      where: { id: idParsed.data },
      data: { ...parsed.data, aktif, fotoUrl },
    });
  } catch (e) {
    await hapusFotoBestEffort(foto.url);
    if (isKnown(e, "P2002")) return { fieldErrors: { nama: [NAMA_DUPLIKAT] }, values };
    if (isKnown(e, "P2003")) return { fieldErrors: { categoryId: [KATEGORI_TIDAK_ADA] }, values };
    if (isKnown(e, "P2025")) return { message: "Data tidak ditemukan.", values };
    throw e;
  }
  if (lama.fotoUrl && lama.fotoUrl !== fotoUrl) await hapusFotoBestEffort(lama.fotoUrl);
  refresh();
  redirect("/admin/produk");
}

export async function setAktifProduk(id: number, aktif: boolean): Promise<ActionState> {
  await requireAdmin();
  const idParsed = idSchema.safeParse(String(id));
  if (!idParsed.success || typeof aktif !== "boolean") return { message: "Data tidak ditemukan." };
  const { count } = await prisma.product.updateMany({
    where: { id: idParsed.data },
    data: { aktif },
  });
  if (count === 0) return { message: "Data tidak ditemukan." };
  refresh();
  return { ok: true };
}

export async function deleteProduk(id: number): Promise<ActionState> {
  await requireAdmin();
  const idParsed = idSchema.safeParse(String(id));
  if (!idParsed.success) return { message: "Data tidak ditemukan." };

  const PESAN_DIPESAN =
    "Produk ini sudah pernah dipesan sehingga tidak bisa dihapus. Nonaktifkan saja agar tidak tampil di katalog.";
  const dipesan = await prisma.orderItem.count({ where: { productId: idParsed.data } });
  if (dipesan > 0) return { message: PESAN_DIPESAN };

  const produk = await prisma.product.findUnique({
    where: { id: idParsed.data },
    select: { fotoUrl: true },
  });
  if (!produk) return { message: "Data tidak ditemukan." };

  try {
    await prisma.product.delete({ where: { id: idParsed.data } });
  } catch (e) {
    if (isKnown(e, "P2003")) return { message: PESAN_DIPESAN };
    if (isKnown(e, "P2025")) return { message: "Data tidak ditemukan." };
    throw e;
  }
  await hapusFotoBestEffort(produk.fotoUrl);
  refresh();
  return { ok: true, message: "Produk dihapus." };
}
