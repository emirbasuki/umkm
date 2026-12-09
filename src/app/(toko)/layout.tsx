import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { CartProvider } from "@/lib/cart/cart-context";
import { CartBar } from "@/components/toko/cart-bar";
import { CartLink } from "@/components/toko/cart-link";
import { CekPesananForm } from "@/components/toko/cek-pesanan-form";
import { namaTokoEfektif } from "@/lib/pengaturan/defaults";
import { getPengaturan } from "@/lib/pengaturan.server";
import { aksenCssVars } from "@/lib/pengaturan/tema";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const nama = namaTokoEfektif(await getPengaturan());
  return {
    // absolute: judul segmen ini tidak ikut template root ("%s | Toko Pastry").
    title: { absolute: nama, template: `%s | ${nama}` },
    description: `Pesan roti dan kue di ${nama}, lalu ambil sendiri di toko.`,
  };
}

export default async function TokoLayout({ children }: { children: React.ReactNode }) {
  const pengaturan = await getPengaturan();
  const namaToko = namaTokoEfektif(pengaturan);
  const wa = pengaturan.whatsapp;
  const infoAmbil = [pengaturan.alamatAmbil, pengaturan.jamAmbil].filter(Boolean).join(" · ");
  return (
    <CartProvider>
      <div
        className={`toko ${bricolage.variable} min-h-screen bg-latar text-teks md:bg-latar-luar md:px-6 md:pb-16 md:pt-6`}
        style={aksenCssVars(pengaturan.warnaAksen)}
      >
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-permukaan focus:px-4 focus:py-3 focus:font-semibold focus:text-teks"
        >
          Lewati ke konten
        </a>
        <div className="mx-auto flex min-h-screen max-w-[1200px] flex-col bg-latar px-4 md:min-h-0 md:rounded-[28px] md:px-7 md:pb-10 md:pt-5">
          <header className="flex items-center justify-between gap-3 py-3.5 md:pt-0">
            <Link
              href="/"
              className="inline-flex min-h-11 min-w-0 items-center break-words font-judul text-[21px] font-bold leading-tight text-teks md:text-2xl"
            >
              {pengaturan.logoUrl ? (
                <Image
                  src={pengaturan.logoUrl}
                  alt={namaToko}
                  width={160}
                  height={40}
                  priority
                  className="h-10 w-auto max-w-[180px] object-contain"
                />
              ) : (
                namaToko
              )}
            </Link>
            <CartLink />
          </header>

          <main id="konten" tabIndex={-1} className="flex-1 pt-1.5 focus:outline-none md:pt-0">
            {children}
          </main>

          <footer className="mt-7 flex flex-col gap-4 border-t border-garis pb-28 pt-5 text-sm text-teks-sekunder md:mt-7 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-5 md:pb-0 md:pt-[22px]">
            <div className="flex flex-col gap-1">
              <p className="font-semibold text-teks">Ambil sendiri</p>
              {infoAmbil ? <p className="break-words">{infoAmbil}</p> : null}
              {wa ? (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center font-medium text-teks underline underline-offset-2"
                >
                  Hubungi toko via WhatsApp
                </a>
              ) : null}
              <p>&copy; {namaToko}</p>
            </div>
            <CekPesananForm />
          </footer>
        </div>
        <CartBar />
      </div>
    </CartProvider>
  );
}
