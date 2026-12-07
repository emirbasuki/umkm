import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { ProdukActions } from "./produk-actions";

export const metadata: Metadata = { title: "Produk" };

function Thumb({ url, nama }: { url: string | null; nama: string }) {
  if (!url) {
    return (
      <div
        aria-hidden
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-gray-200 text-xs text-gray-700"
      >
        Tanpa foto
      </div>
    );
  }
  return (
    <Image
      src={url}
      alt={`Foto ${nama}`}
      width={56}
      height={56}
      className="h-14 w-14 shrink-0 rounded-md object-cover"
    />
  );
}

function Badge({ aktif }: { aktif: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
        aktif ? "bg-green-100 text-green-900" : "bg-gray-200 text-gray-800"
      }`}
    >
      {aktif ? "Aktif" : "Nonaktif"}
    </span>
  );
}

export default async function ProdukPage() {
  await requireAdmin();
  const [produk, jumlahKategori] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: { category: { select: { nama: true } } },
    }),
    prisma.category.count(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900">Produk</h1>
        {jumlahKategori > 0 ? (
          <Link href="/admin/produk/baru" className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
            Tambah produk
          </Link>
        ) : null}
      </div>

      {jumlahKategori === 0 ? (
        <EmptyState title="Belum ada kategori">
          Buat kategori dulu di halaman{" "}
          <Link href="/admin/kategori" className="underline">
            Kategori
          </Link>{" "}
          sebelum menambah produk.
        </EmptyState>
      ) : produk.length === 0 ? (
        <EmptyState title="Belum ada produk">
          <Link href="/admin/produk/baru" className="underline">
            Tambah produk pertama
          </Link>
        </EmptyState>
      ) : (
        <>
          {/* Mobile: kartu */}
          <ul className="space-y-3 md:hidden">
            {produk.map((p) => (
              <li key={p.id} className="space-y-3 rounded-md border border-gray-300 p-3">
                <div className="flex gap-3">
                  <Thumb url={p.fotoUrl} nama={p.nama} />
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900">{p.nama}</p>
                    <p className="text-sm text-gray-700">{p.category.nama}</p>
                    <p className="text-sm text-gray-900">
                      {formatRupiah(p.harga)} &middot; stok {p.stok}
                    </p>
                    <Badge aktif={p.aktif} />
                  </div>
                </div>
                <ProdukActions id={p.id} nama={p.nama} aktif={p.aktif} />
              </li>
            ))}
          </ul>

          {/* Desktop: tabel */}
          <table className="hidden w-full text-left text-sm md:table">
            <caption className="sr-only">Daftar produk</caption>
            <thead className="border-b border-gray-300 text-gray-700">
              <tr>
                <th scope="col" className="py-2 pr-3">Foto</th>
                <th scope="col" className="py-2 pr-3">Nama</th>
                <th scope="col" className="py-2 pr-3">Kategori</th>
                <th scope="col" className="py-2 pr-3">Harga</th>
                <th scope="col" className="py-2 pr-3">Stok</th>
                <th scope="col" className="py-2 pr-3">Status</th>
                <th scope="col" className="py-2">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {produk.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-3"><Thumb url={p.fotoUrl} nama={p.nama} /></td>
                  <td className="py-2 pr-3 font-medium text-gray-900">{p.nama}</td>
                  <td className="py-2 pr-3">{p.category.nama}</td>
                  <td className="py-2 pr-3">{formatRupiah(p.harga)}</td>
                  <td className="py-2 pr-3">{p.stok}</td>
                  <td className="py-2 pr-3"><Badge aktif={p.aktif} /></td>
                  <td className="py-2"><ProdukActions id={p.id} nama={p.nama} aktif={p.aktif} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
