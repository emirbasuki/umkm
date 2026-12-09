import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { idSchema } from "@/lib/validation/common";
import { ProdukForm } from "../../produk-form";
import { updateProduk } from "../../actions";

export const metadata: Metadata = { title: "Edit Produk" };

export default async function EditProdukPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const parsed = idSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const [produk, kategori] = await Promise.all([
    prisma.product.findUnique({ where: { id: parsed.data } }),
    prisma.category.findMany({ orderBy: { nama: "asc" } }),
  ]);
  if (!produk) notFound();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900">Edit produk</h1>
      {produk.fotoUrl ? (
        <Image
          src={produk.fotoUrl}
          alt={`Foto ${produk.nama}`}
          width={160}
          height={160}
          className="h-40 w-40 rounded-md border border-gray-300 object-cover"
        />
      ) : null}
      <ProdukForm
        action={updateProduk.bind(null, produk.id)}
        kategori={kategori}
        initial={{
          nama: produk.nama,
          categoryId: String(produk.categoryId),
          deskripsi: produk.deskripsi ?? "",
          harga: String(produk.harga),
          stok: String(produk.stok),
          aktif: produk.aktif,
        }}
        fotoUrl={produk.fotoUrl}
        submitLabel="Simpan perubahan"
      />
    </div>
  );
}
