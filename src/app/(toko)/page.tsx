import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { namaTokoEfektif } from "@/lib/pengaturan/defaults";
import { getPengaturan } from "@/lib/pengaturan.server";
import { kategoriSlugSchema } from "@/lib/validation/kategori";
import { TokoEmpty, tautanTombol } from "@/components/toko/toko-empty";
import { ProductCard } from "@/components/toko/product-card";

export const dynamic = "force-dynamic";

const pilBase =
  "inline-flex min-h-11 flex-none items-center rounded-full px-4 text-sm transition-colors md:px-[18px] md:text-[15px]";
const pilAktif = "bg-teks font-semibold text-permukaan";
const pilBiasa = "border border-kartu bg-permukaan font-medium text-teks hover:border-batas-input";

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string | string[] }>;
}) {
  const sp = await searchParams;
  const kategoriRaw = (Array.isArray(sp.kategori) ? sp.kategori[0] : sp.kategori) || undefined;
  const slugParsed = kategoriRaw === undefined ? null : kategoriSlugSchema.safeParse(kategoriRaw);
  const slugDipilih = slugParsed?.success ? slugParsed.data : null;
  const kategoriDipilih = slugDipilih
    ? await prisma.category.findUnique({ where: { slug: slugDipilih }, select: { id: true, slug: true, nama: true } })
    : null;
  // Parameter ada tetapi tidak valid / tidak ditemukan.
  const kategoriTidakAda = kategoriRaw !== undefined && !kategoriDipilih;
  const kategoriId = kategoriDipilih?.id ?? null;

  const tersedia = { aktif: true, stok: { gt: 0 } } as const;
  const [pengaturan, kategori, produk] = await Promise.all([
    getPengaturan(),
    prisma.category.findMany({
      where: { products: { some: tersedia } },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true, slug: true },
    }),
    kategoriTidakAda
      ? Promise.resolve([])
      : prisma.product.findMany({
          where: { ...tersedia, ...(kategoriId ? { categoryId: kategoriId } : {}) },
          orderBy: [{ category: { nama: "asc" } }, { nama: "asc" }],
          select: { id: true, nama: true, deskripsi: true, harga: true, stok: true, fotoUrl: true },
        }),
  ]);

  const namaToko = namaTokoEfektif(pengaturan);
  const judul = kategoriDipilih?.nama ?? namaToko;
  const bannerUrl = pengaturan.bannerUrl;
  const semuaAktif = kategoriId === null && !kategoriTidakAda;

  return (
    <div className="flex flex-col gap-4 md:gap-7">
      <section className="flex flex-col gap-4 md:flex-row md:items-stretch md:gap-6">
        <div className="flex min-w-0 flex-col justify-end gap-2.5 md:flex-1 md:gap-3.5 md:py-2">
          <h1 className="break-words font-judul text-[44px] font-bold leading-none tracking-[-0.02em] text-balance md:text-[76px] md:leading-[0.98]">
            {judul}
          </h1>
          <p className="max-w-[440px] text-[15px] leading-normal text-teks-sekunder md:text-[17px] md:leading-[1.55]">
            Pesan di sini, ambil sendiri di toko. Bayar lewat transfer bank atau QRIS setelah pesanan dibuat.
          </p>
        </div>
        {bannerUrl ? (
          <div className="relative aspect-[2/1] w-full overflow-hidden rounded-[20px] bg-foto-kosong md:aspect-[3/2] md:flex-1 md:rounded-[22px]">
            <Image
              src={bannerUrl}
              alt={`Banner ${namaToko}`}
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 1200px) 560px, (min-width: 768px) 46vw, 100vw"
              className="object-cover"
            />
          </div>
        ) : null}
      </section>

      {kategori.length > 0 ? (
        <nav aria-label="Kategori" className="-mx-4 -my-2 overflow-x-auto px-4 py-2 md:mx-0 md:overflow-visible md:px-0">
          <ul className="flex gap-2 md:flex-wrap">
            <li className="flex-none">
              <Link
                href="/"
                aria-current={semuaAktif ? "page" : undefined}
                className={`${pilBase} ${semuaAktif ? pilAktif : pilBiasa}`}
              >
                Semua
              </Link>
            </li>
            {kategori.map((k) => (
              <li key={k.id} className="flex-none">
                <Link
                  href={`/?kategori=${k.slug}`}
                  aria-current={kategoriId === k.id ? "page" : undefined}
                  className={`${pilBase} ${kategoriId === k.id ? pilAktif : pilBiasa}`}
                >
                  {k.nama}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {kategoriTidakAda ? (
        <TokoEmpty title="Kategori tidak ditemukan">
          <Link href="/" className={tautanTombol}>
            Lihat semua
          </Link>
        </TokoEmpty>
      ) : produk.length === 0 ? (
        kategoriId !== null ? (
          <TokoEmpty title="Belum ada produk di kategori ini">
            <Link href="/" className={tautanTombol}>
              Lihat semua
            </Link>
          </TokoEmpty>
        ) : (
          <TokoEmpty title="Belum ada produk tersedia">Silakan kembali lagi nanti.</TokoEmpty>
        )
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3 text-sm text-teks-sekunder md:border-t md:border-garis md:pt-[18px] md:text-[15px]">
            <p>
              <b className="font-semibold text-teks">{produk.length}</b> produk tersedia
            </p>
            <p className="hidden text-sm md:block">Stok habis otomatis disembunyikan</p>
          </div>
          <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:gap-4">
            {produk.map((p) => (
              <ProductCard key={p.id} produk={p} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
