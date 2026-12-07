import Link from "next/link";

// Catatan: status HTTP tetap 200 karena loading.tsx men-stream halaman; diterima
// untuk area admin (noindex).
export default function AdminNotFound() {
  return (
    <div>
      <h1 className="text-xl font-semibold text-gray-900">Data tidak ditemukan</h1>
      <p className="mt-2 text-gray-700">Data yang Anda cari tidak ada atau sudah dihapus.</p>
      <p className="mt-4 flex gap-4 text-sm">
        <Link href="/admin/produk" className="text-blue-800 underline">
          Kembali ke Produk
        </Link>
        <Link href="/admin/kategori" className="text-blue-800 underline">
          Kembali ke Kategori
        </Link>
      </p>
    </div>
  );
}
