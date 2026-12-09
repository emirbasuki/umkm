import Link from "next/link";
import { TokoEmpty, tautanTombol } from "@/components/toko/toko-empty";

export default function PesananNotFound() {
  return (
    <div className="mx-auto max-w-xl">
      <TokoEmpty title="Pesanan tidak ditemukan">
        <p>Periksa kembali kode pesanan Anda.</p>
        <p className="mt-4">
          <Link href="/" className={tautanTombol}>
            Kembali ke katalog
          </Link>
        </p>
      </TokoEmpty>
    </div>
  );
}
