import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/ui/empty-state";
import { ProdukForm } from "../produk-form";
import { createProduk } from "../actions";

export const metadata: Metadata = { title: "Tambah Produk" };

export default async function ProdukBaruPage() {
  await requireAdmin();
  const kategori = await prisma.category.findMany({ orderBy: { nama: "asc" } });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900">Tambah produk</h1>
      {kategori.length === 0 ? (
        <EmptyState title="Belum ada kategori">
          Buat kategori dulu di halaman{" "}
          <Link href="/admin/kategori" className="underline">
            Kategori
          </Link>
          .
        </EmptyState>
      ) : (
        <ProdukForm
          action={createProduk}
          kategori={kategori}
          initial={{ nama: "", categoryId: "", deskripsi: "", harga: "", stok: "0", aktif: true }}
          submitLabel="Simpan produk"
        />
      )}
    </div>
  );
}
