"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { type ActionState, formValues, zodFieldErrors } from "@/lib/action-state";
import { idSchema } from "@/lib/validation/common";
import { slugify } from "@/lib/slug";
import { kategoriSchema } from "@/lib/validation/kategori";

const NAMA_DUPLIKAT = "Kategori dengan nama ini sudah ada.";
const SLUG_DUPLIKAT = "Nama ini menghasilkan alamat yang sama dengan kategori lain.";

// P2002 bisa dari kolom nama atau slug; target menentukan pesannya.
function pesanDuplikat(e: Prisma.PrismaClientKnownRequestError): string {
  const target = e.meta?.target;
  const kolom = Array.isArray(target) ? target.join(",") : String(target ?? "");
  return kolom.includes("slug") ? SLUG_DUPLIKAT : NAMA_DUPLIKAT;
}

export async function createKategori(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const values = formValues(formData, ["nama"]);
  const parsed = kategoriSchema.safeParse({ nama: formData.get("nama") });
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  try {
    await prisma.category.create({ data: { nama: parsed.data.nama, slug: slugify(parsed.data.nama) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { fieldErrors: { nama: [pesanDuplikat(e)] }, values };
    }
    throw e;
  }
  revalidatePath("/admin/kategori");
  revalidatePath("/admin/produk");
  return { ok: true, message: "Kategori ditambahkan." };
}

export async function updateKategori(
  id: number,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const values = formValues(formData, ["nama"]);
  const idParsed = idSchema.safeParse(String(id));
  if (!idParsed.success) return { message: "Data tidak ditemukan.", values };
  const parsed = kategoriSchema.safeParse({ nama: formData.get("nama") });
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values };

  try {
    await prisma.category.update({
      where: { id: idParsed.data },
      data: { nama: parsed.data.nama, slug: slugify(parsed.data.nama) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return { fieldErrors: { nama: [pesanDuplikat(e)] }, values };
      if (e.code === "P2025") return { message: "Data tidak ditemukan.", values };
    }
    throw e;
  }
  revalidatePath("/admin/kategori");
  revalidatePath("/admin/produk");
  redirect("/admin/kategori");
}

export async function deleteKategori(id: number): Promise<ActionState> {
  await requireAdmin();
  const idParsed = idSchema.safeParse(String(id));
  if (!idParsed.success) return { message: "Data tidak ditemukan." };

  const jumlah = await prisma.product.count({ where: { categoryId: idParsed.data } });
  if (jumlah > 0) {
    return {
      message: `Kategori masih memiliki ${jumlah} produk. Pindahkan atau hapus produknya terlebih dahulu.`,
    };
  }
  try {
    await prisma.category.delete({ where: { id: idParsed.data } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025") return { message: "Data tidak ditemukan." };
      if (e.code === "P2003") {
        return { message: "Kategori masih memiliki produk. Pindahkan atau hapus produknya terlebih dahulu." };
      }
    }
    throw e;
  }
  revalidatePath("/admin/kategori");
  revalidatePath("/admin/produk");
  return { ok: true, message: "Kategori dihapus." };
}
