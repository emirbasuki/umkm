import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { getPengaturanAdmin } from "@/lib/pengaturan.server";
import { GambarForm } from "./gambar-form";
import { InfoTokoForm } from "./info-toko-form";
import { TemaForm } from "./tema-form";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default async function PengaturanPage() {
  await requireAdmin();
  const p = await getPengaturanAdmin();

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold text-gray-900">Pengaturan toko</h1>

      <section aria-labelledby="sec-info">
        <h2 id="sec-info" className="mb-3 text-lg font-medium text-gray-900">
          Info toko dan pembayaran
        </h2>
        <InfoTokoForm
          initial={{
            namaToko: p.namaToko ?? "",
            alamatAmbil: p.alamatAmbil ?? "",
            jamAmbil: p.jamAmbil ?? "",
            whatsapp: p.whatsapp ?? "",
            bankNama: p.bankNama ?? "",
            bankNoRekening: p.bankNoRekening ?? "",
            bankAtasNama: p.bankAtasNama ?? "",
            teksSetelahPesan: p.teksSetelahPesan ?? "",
          }}
        />
      </section>

      <section aria-labelledby="sec-logo">
        <h2 id="sec-logo" className="mb-3 text-lg font-medium text-gray-900">
          Logo
        </h2>
        <GambarForm
          jenis="logo"
          label="Logo"
          hint="JPG, PNG, atau WEBP, maks. 4 MB. Tampil setinggi 40 piksel di header toko."
          url={p.logoUrl}
          previewClass="h-24 w-24"
          previewAlt="Logo toko saat ini"
        />
      </section>

      <section aria-labelledby="sec-banner">
        <h2 id="sec-banner" className="mb-3 text-lg font-medium text-gray-900">
          Banner katalog
        </h2>
        <GambarForm
          jenis="banner"
          label="Banner"
          hint="JPG, PNG, atau WEBP, maks. 4 MB, lebar minimal 800 piksel. Disarankan rasio 3:2."
          url={p.bannerUrl}
          previewClass="aspect-[3/2] w-full max-w-sm"
          previewAlt="Banner katalog saat ini"
        />
      </section>

      <section aria-labelledby="sec-qris">
        <h2 id="sec-qris" className="mb-3 text-lg font-medium text-gray-900">
          Gambar QRIS
        </h2>
        <GambarForm
          jenis="qris"
          label="Gambar QRIS"
          hint="JPG, PNG, atau WEBP, maks. 4 MB, sisi terpendek minimal 300 piksel. Disimpan tanpa kompresi agar tetap terbaca. Hanya tampil di status pesanan yang masih baru atau diproses."
          url={p.qrisUrl}
          previewClass="h-56 w-56"
          previewAlt="Gambar QRIS saat ini"
        />
      </section>

      <section aria-labelledby="sec-tema">
        <h2 id="sec-tema" className="mb-3 text-lg font-medium text-gray-900">
          Warna aksen
        </h2>
        <TemaForm initialKey={p.warnaAksen} />
      </section>
    </div>
  );
}
