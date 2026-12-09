import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/ui/empty-state";
import { KategoriForm } from "./kategori-form";
import { DeleteKategoriButton } from "./delete-kategori-button";
import { createKategori } from "./actions";

export const metadata: Metadata = { title: "Kategori" };

export default async function KategoriPage() {
  await requireAdmin();
  const kategori = await prisma.category.findMany({
    orderBy: { nama: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold text-gray-900">Kategori</h1>

      <section aria-labelledby="tambah-kategori" className="max-w-md">
        <h2 id="tambah-kategori" className="mb-3 text-lg font-medium text-gray-900">
          Tambah kategori
        </h2>
        <KategoriForm action={createKategori} submitLabel="Tambah" />
      </section>

      <section aria-labelledby="daftar-kategori">
        <h2 id="daftar-kategori" className="mb-3 text-lg font-medium text-gray-900">
          Daftar kategori
        </h2>
        {kategori.length === 0 ? (
          <EmptyState title="Belum ada kategori">Tambahkan kategori pertama lewat form di atas.</EmptyState>
        ) : (
          <ul className="divide-y divide-gray-300 rounded-md border border-gray-300">
            {kategori.map((k) => (
              <li key={k.id} className="flex flex-wrap items-start justify-between gap-3 p-3">
                <div>
                  <p className="font-medium text-gray-900">{k.nama}</p>
                  <p className="text-sm text-gray-700">{k._count.products} produk</p>
                  <p className="text-xs text-gray-700">Alamat: {k.slug}</p>
                </div>
                <div className="flex items-start gap-2">
                  <Link
                    href={`/admin/kategori/${k.id}/edit`}
                    className="rounded-md border border-gray-400 px-3 py-1 text-sm text-gray-900 hover:bg-gray-100"
                  >
                    Edit
                  </Link>
                  <DeleteKategoriButton id={k.id} nama={k.nama} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
