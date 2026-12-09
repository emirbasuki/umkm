// Uji konkurensi createOrder terhadap DB test lokal (umkm_test, DATABASE_URL_TEST).
// Skema umkm_test harus sudah ada (lihat CLAUDE.md, bagian Toko/Test).
// Jalankan: corepack pnpm exec tsx scripts/uji-checkout-bersamaan.ts
import type { PrismaClient } from "@prisma/client";
import type { CreateOrderResult } from "@/lib/orders/create-order";

try {
  process.loadEnvFile();
} catch {
  // .env tidak ada; pakai env proses
}

// Penjaga: hanya boleh jalan di database test lokal.
function urlTest(): string {
  const raw = process.env.DATABASE_URL_TEST;
  if (!raw) {
    console.error("DATABASE_URL_TEST belum diatur. Skrip dihentikan.");
    process.exit(1);
  }
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    console.error("DATABASE_URL_TEST tidak valid. Skrip dihentikan.");
    process.exit(1);
  }
  const dbName = decodeURIComponent(u.pathname.replace(/^\//, ""));
  if (!["localhost", "127.0.0.1"].includes(u.hostname) || dbName !== "umkm_test") {
    console.error("Ditolak: skrip hanya boleh berjalan pada database umkm_test di localhost/127.0.0.1.");
    process.exit(1);
  }
  return raw;
}

const URL_TEST = urlTest();
process.env.DATABASE_URL = URL_TEST;
process.env.DIRECT_URL = URL_TEST;

let prisma: PrismaClient;
let createOrder: typeof import("@/lib/orders/create-order").createOrder;

const NAMA_KATEGORI = "__UJI__";
const pembeli = { nama: "Penguji", noHp: "081234567890", catatan: null };

let categoryId = 0;
let seq = 0;
const productIds: number[] = [];
let gagal = 0;

async function buatProduk(stok: number, harga = 10000, aktif = true) {
  const p = await prisma.product.create({
    data: { categoryId, nama: `Uji-${Date.now()}-${seq++}`, harga, stok, aktif },
  });
  productIds.push(p.id);
  return p.id;
}

const stokDari = async (id: number) => (await prisma.product.findUniqueOrThrow({ where: { id } })).stok;
// Hanya order yang dibuat skrip ini (memuat produk uji).
const jumlahOrder = () => prisma.order.count({ where: { items: { some: { productId: { in: productIds } } } } });

function lapor(nama: string, lulus: boolean, detail = "") {
  if (!lulus) gagal++;
  console.log(`${lulus ? "PASS" : "FAIL"}  ${nama}${detail ? ` -- ${detail}` : ""}`);
}

async function bersihkan() {
  const lama = await prisma.product.findMany({ where: { category: { nama: NAMA_KATEGORI } }, select: { id: true } });
  const ids = [...new Set([...productIds, ...lama.map((p) => p.id)])];
  await prisma.order.deleteMany({ where: { items: { some: { productId: { in: ids } } } } });
  await prisma.product.deleteMany({ where: { id: { in: ids } } });
  await prisma.category.deleteMany({ where: { nama: NAMA_KATEGORI } });
}

const ringkas = (rs: CreateOrderResult[]) => {
  const c: Record<string, number> = {};
  for (const r of rs) c[r.ok ? "ok" : r.alasan] = (c[r.ok ? "ok" : r.alasan] ?? 0) + 1;
  return JSON.stringify(c);
};

async function main() {
  ({ prisma } = await import("@/lib/db"));
  ({ createOrder } = await import("@/lib/orders/create-order"));
  await bersihkan();
  categoryId = (await prisma.category.create({ data: { nama: NAMA_KATEGORI, slug: "uji-checkout-bersamaan" } })).id;

  // 1a. stok 1, 10 pesanan paralel
  {
    const p = await buatProduk(1);
    const rs = await Promise.all(
      Array.from({ length: 10 }, () => createOrder({ ...pembeli, items: [{ productId: p, qty: 1 }] })),
    );
    const ok = rs.filter((r) => r.ok).length;
    const stok = rs.filter((r) => !r.ok && r.alasan === "STOK").length;
    lapor("1a stok 1 x 10 paralel: 1 ok, 9 STOK, stok 0", ok === 1 && stok === 9 && (await stokDari(p)) === 0, ringkas(rs));
  }
  // 1b. stok 3, 10 pesanan qty 2
  {
    const p = await buatProduk(3);
    const rs = await Promise.all(
      Array.from({ length: 10 }, () => createOrder({ ...pembeli, items: [{ productId: p, qty: 2 }] })),
    );
    const ok = rs.filter((r) => r.ok).length;
    const sisa = await stokDari(p);
    lapor("1b stok 3, qty 2 x 10: maks 1 ok, stok >= 0", ok <= 1 && sisa >= 0 && sisa === 3 - 2 * ok, `${ringkas(rs)} sisa=${sisa}`);
  }
  // 2. urutan terbalik, tanpa deadlock
  {
    const a = await buatProduk(100);
    const b = await buatProduk(100);
    const rs = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        createOrder({
          ...pembeli,
          items: i % 2 === 0 ? [{ productId: a, qty: 1 }, { productId: b, qty: 1 }] : [{ productId: b, qty: 1 }, { productId: a, qty: 1 }],
        }),
      ),
    );
    const semuaOk = rs.every((r) => r.status === "fulfilled" && r.value.ok);
    const [sa, sb] = [await stokDari(a), await stokDari(b)];
    lapor("2 urutan A,B / B,A x 20: semua ok, tanpa deadlock", semuaOk && sa === 80 && sb === 80, `stokA=${sa} stokB=${sb}`);
  }
  // 3. rollback
  {
    const a = await buatProduk(10);
    const c = await buatProduk(1);
    const sebelum = await jumlahOrder();
    const r = await createOrder({ ...pembeli, items: [{ productId: a, qty: 1 }, { productId: c, qty: 99 }] });
    const lulus =
      !r.ok && r.alasan === "STOK" && r.masalah.length === 1 && r.masalah[0].productId === c &&
      (await stokDari(a)) === 10 && (await jumlahOrder()) === sebelum;
    lapor("3 rollback: hanya C bermasalah, stok A tetap, order tidak bertambah", lulus, JSON.stringify(r));
  }
  // 4. nonaktif
  {
    const p = await buatProduk(5, 10000, false);
    const r = await createOrder({ ...pembeli, items: [{ productId: p, qty: 1 }] });
    lapor("4 produk nonaktif tidak tersedia", !r.ok && r.alasan === "STOK" && r.masalah[0]?.aktif === false && (await stokDari(p)) === 5, JSON.stringify(r));
  }
  // 5. tabrakan kode
  {
    const p = await buatProduk(10);
    const pertama = await createOrder({ ...pembeli, items: [{ productId: p, qty: 1 }] });
    if (!pertama.ok) throw new Error("setup kasus 5 gagal");
    let panggilan = 0;
    const r1 = await createOrder(
      { ...pembeli, items: [{ productId: p, qty: 1 }] },
      { generateCode: () => (++panggilan === 1 ? pertama.kode : "ZZZZZZZZ") },
    );
    lapor("5a kode bentrok lalu kode baru -> ok", r1.ok && r1.kode === "ZZZZZZZZ" && panggilan === 2 && (await stokDari(p)) === 8, JSON.stringify(r1));

    const sebelum = await stokDari(p);
    let n = 0;
    const r2 = await createOrder(
      { ...pembeli, items: [{ productId: p, qty: 1 }] },
      { generateCode: () => (n++, pertama.kode) },
    );
    lapor("5b selalu bentrok -> KODE_GAGAL, stok tetap", !r2.ok && r2.alasan === "KODE_GAGAL" && n === 3 && (await stokDari(p)) === sebelum, `${JSON.stringify(r2)} percobaan=${n}`);
  }
  // 6. harga dari DB
  {
    const a = await buatProduk(10, 12345);
    const b = await buatProduk(10, 6789);
    const r = await createOrder({ ...pembeli, items: [{ productId: b, qty: 3 }, { productId: a, qty: 2 }] });
    let lulus = false;
    if (r.ok) {
      await prisma.product.update({ where: { id: a }, data: { harga: 99999 } }); // harga berubah setelah pesan
      const o = await prisma.order.findUniqueOrThrow({ where: { kode: r.kode }, include: { items: true } });
      const hargaA = o.items.find((i) => i.productId === a)?.hargaSatuan;
      const hargaB = o.items.find((i) => i.productId === b)?.hargaSatuan;
      lulus = hargaA === 12345 && hargaB === 6789 && o.total === 2 * 12345 + 3 * 6789;
    }
    lapor("6 hargaSatuan dan total dari DB", lulus, JSON.stringify(r));
  }
  // 7. overflow
  {
    const a = await buatProduk(100, 100_000_000);
    const b = await buatProduk(100, 100_000_000);
    const sebelum = await jumlahOrder();
    const r = await createOrder({ ...pembeli, items: [{ productId: a, qty: 20 }, { productId: b, qty: 20 }] });
    lapor(
      "7 overflow total -> TOTAL_TERLALU_BESAR, stok tetap",
      !r.ok && r.alasan === "TOTAL_TERLALU_BESAR" && (await stokDari(a)) === 100 && (await stokDari(b)) === 100 && (await jumlahOrder()) === sebelum,
      JSON.stringify(r),
    );
  }
  // 8. totalDilihat
  {
    const p = await buatProduk(10, 5000);
    const salah = await createOrder({ ...pembeli, items: [{ productId: p, qty: 2 }], totalDilihat: 9999 });
    lapor("8a totalDilihat salah -> HARGA_BERUBAH, stok tetap", !salah.ok && salah.alasan === "HARGA_BERUBAH" && (await stokDari(p)) === 10, JSON.stringify(salah));
    const benar = await createOrder({ ...pembeli, items: [{ productId: p, qty: 2 }], totalDilihat: 10000 });
    lapor("8b totalDilihat benar -> ok", benar.ok && (await stokDari(p)) === 8, JSON.stringify(benar));
  }
}

main()
  .catch((e) => {
    gagal++;
    console.error("Skrip uji error:", e);
  })
  .finally(async () => {
    try {
      await bersihkan();
    } catch (e) {
      gagal++;
      console.error("Pembersihan gagal:", e);
    }
    await prisma?.$disconnect();
    console.log(gagal === 0 ? "\nSEMUA LULUS" : `\n${gagal} KASUS GAGAL`);
    process.exit(gagal === 0 ? 0 : 1);
  });
