import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth-guard";
import { getPengaturanAdmin, pengaturanBelumLengkap } from "@/lib/pengaturan.server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireAdmin();
  const belum = pengaturanBelumLengkap(await getPengaturanAdmin());

  return (
    <div className="space-y-6">
      {belum.length > 0 ? (
        <section
          aria-labelledby="lengkapi-pengaturan"
          role="status"
          className="max-w-xl rounded-md border border-amber-400 bg-amber-50 p-4 text-amber-950"
        >
          <h2 id="lengkapi-pengaturan" className="font-semibold">
            Lengkapi pengaturan toko
          </h2>
          <p className="mt-1 text-sm">Pembeli belum bisa melihat info berikut di toko Anda:</p>
          <ul className="mt-2 list-inside list-disc text-sm">
            {belum.map((b) => (
              <li key={b.key}>{b.label}</li>
            ))}
          </ul>
          <Link
            href="/admin/pengaturan"
            className="mt-3 inline-flex min-h-11 items-center rounded-md bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-700"
          >
            Buka pengaturan toko
          </Link>
        </section>
      ) : null}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard (segera)</h1>
        <p className="mt-2 text-gray-700">Ringkasan penjualan akan tersedia di fase berikutnya.</p>
      </div>
    </div>
  );
}
