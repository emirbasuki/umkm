import type { Metadata } from "next";
import { KeranjangView } from "./keranjang-view";
import { getPengaturan } from "@/lib/pengaturan.server";

// Info toko (alamat, jam ambil) dibaca dari database saat request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Keranjang" };

export default async function KeranjangPage() {
  const p = await getPengaturan();
  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-4">
      <h1 className="font-judul text-4xl font-bold leading-none tracking-[-0.02em] md:text-5xl">Keranjang</h1>
      <KeranjangView alamat={p.alamatAmbil} jamAmbil={p.jamAmbil} />
    </div>
  );
}
