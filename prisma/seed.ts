import { PrismaClient, OrderStatus, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { generateOrderCode } from "../src/lib/order-code";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

const envSchema = z.object({
  // Email dinormalisasi agar unique index (case-sensitive) dan login nanti konsisten.
  ADMIN_EMAIL: z
    .email("ADMIN_EMAIL harus berupa email yang valid")
    .transform((s) => s.trim().toLowerCase()),
  // bcrypt hanya memakai 72 byte pertama; tolak yang lebih panjang daripada dipotong diam-diam.
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD minimal 8 karakter")
    .max(72, "ADMIN_PASSWORD maksimal 72 karakter"),
});

const CATALOG: Record<
  string,
  { nama: string; harga: number; stok: number; deskripsi?: string; aktif?: boolean }[]
> = {
  "Salt Bread": [
    { nama: "Salt Bread Original", harga: 15000, stok: 20, deskripsi: "Roti gulung berlapis mentega dengan taburan garam laut." },
    { nama: "Salt Bread Cheese", harga: 20000, stok: 3 },
    { nama: "Salt Bread Garlic", harga: 18000, stok: 12 },
    { nama: "Salt Bread Cokelat", harga: 20000, stok: 8 },
  ],
  "Croissant & Viennoiserie": [
    { nama: "Butter Croissant", harga: 22000, stok: 15, deskripsi: "Renyah di luar, lembut berlapis di dalam." },
    { nama: "Pain au Chocolat", harga: 25000, stok: 4 },
    { nama: "Almond Croissant", harga: 30000, stok: 6 },
    { nama: "Cromboloni Pistachio", harga: 35000, stok: 2 },
    { nama: "Cromboloni Cokelat", harga: 32000, stok: 10 },
  ],
  "Roti Manis": [
    { nama: "Cinnamon Roll", harga: 22000, stok: 18, deskripsi: "Gulungan kayu manis dengan glaze keju krim." },
    { nama: "Roti Sobek Cokelat Keju", harga: 30000, stok: 7 },
    { nama: "Bomboloni Vanilla", harga: 12000, stok: 0, aktif: false },
  ],
  "Kue & Tart": [
    { nama: "Banana Bread Loaf", harga: 55000, stok: 5 },
    { nama: 'Burnt Cheesecake 6"', harga: 185000, stok: 1 },
  ],
};

const NAMA = [
  "Siti Rahmawati", "Budi Santoso", "Dewi Lestari", "Agus Prasetyo",
  "Rina Wulandari", "Fajar Nugroho", "Maya Sari", "Dimas Aditya",
  "Putri Anggraini", "Hendra Wijaya", "Lia Permata", "Rizky Ramadhan",
  "Nanda Kusuma", "Wulan Safitri", "Eko Firmansyah", "Intan Maharani",
];

const CATATAN = [
  "Tolong dikemas rapi ya",
  "Diambil jam 5 sore",
  "Untuk hadiah ulang tahun",
  "Jangan terlalu manis",
  "Dipisah per kotak",
  "Tambah pisau plastik",
];

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[rand(0, arr.length - 1)];
}

function noHp(): string {
  let s = "08" + pick(["12", "13", "21", "52", "57", "78", "81", "95"]);
  while (s.length < rand(11, 12)) s += rand(0, 9);
  return s;
}

// Waktu pesanan: `daysAgo` hari lalu (tanggal WIB), jam 07:00-20:00 WIB (UTC = WIB - 7 jam).
function orderTime(daysAgo: number, now: Date): Date {
  const wib = new Date(now.getTime() + 7 * 3600_000);
  const hour = rand(7, 19);
  const minute = rand(0, 59);
  const t = new Date(
    Date.UTC(
      wib.getUTCFullYear(),
      wib.getUTCMonth(),
      wib.getUTCDate() - daysAgo,
      hour - 7,
      minute,
      rand(0, 59),
    ),
  );
  // Jangan di masa depan (untuk pesanan hari ini).
  if (t.getTime() > now.getTime()) {
    return new Date(now.getTime() - rand(5, 90) * 60_000);
  }
  return t;
}

function pickStatus(ageDays: number): OrderStatus {
  const r = Math.random();
  if (ageDays > 2) return r < 0.1 ? "DIBATALKAN" : "SELESAI";
  if (r < 0.08) return "DIBATALKAN";
  if (r < 0.4) return "BARU";
  if (r < 0.65) return "DIPROSES";
  return "SELESAI";
}

async function main() {
  // ADMIN_EMAIL/ADMIN_PASSWORD hanya dibutuhkan saat belum ada user.
  const perluAdmin = (await prisma.user.count()) === 0;
  const parsed = envSchema.safeParse(process.env);
  if (perluAdmin && !parsed.success) {
    console.error("Env seed tidak valid:");
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.success
    ? parsed.data
    : { ADMIN_EMAIL: "", ADMIN_PASSWORD: "" };

  // Admin hanya dibuat bila belum ada user sama sekali (toko ini satu admin). Email/password
  // yang kemudian diganti lewat /admin/akun tidak pernah ditimpa atau diduplikasi oleh seed.
  if ((await prisma.user.count()) === 0) {
    await prisma.user.create({
      data: {
        nama: "Admin",
        email: ADMIN_EMAIL,
        passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
      },
    });
    console.log("Admin awal dibuat.");
  } else {
    console.log("Admin sudah ada; seed tidak mengubah akun.");
  }

  // Data contoh (kategori, produk, pesanan, pengaturan toko) hanya di non-production,
  // atau di production bila SEED_DEMO="true".
  const demo = process.env.NODE_ENV !== "production" || process.env.SEED_DEMO === "true";
  if (demo) {
    await seedKatalog();
    if ((await prisma.order.count()) === 0) await seedOrders();
    await seedPengaturanContoh();
  } else {
    console.log("Data contoh dilewati (production tanpa SEED_DEMO=true).");
  }

  const [users, categories, products] = await Promise.all([
    prisma.user.count(),
    prisma.category.count(),
    prisma.product.count(),
  ]);
  const perStatus = await prisma.order.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  console.log(`User: ${users}`);
  console.log(`Kategori: ${categories}`);
  console.log(`Produk: ${products}`);
  console.log("Pesanan per status:");
  for (const s of ["BARU", "DIPROSES", "SELESAI", "DIBATALKAN"] as const) {
    console.log(`  ${s}: ${perStatus.find((x) => x.status === s)?._count._all ?? 0}`);
  }
}

// Kategori & produk (tidak menimpa data yang sudah ada).
async function seedKatalog() {
  for (const [kategori, produk] of Object.entries(CATALOG)) {
    const slug = slugify(kategori);
    const ada = await prisma.category.findMany({
      where: { OR: [{ nama: kategori }, { slug }] },
    });
    let category = ada.find((c) => c.nama === kategori);
    if (!category) {
      if (ada.length > 0) {
        console.warn(
          `Peringatan: kategori "${kategori}" dilewati karena alamat "${slug}" sudah dipakai kategori "${ada[0].nama}".`,
        );
        continue;
      }
      category = await prisma.category.create({ data: { nama: kategori, slug } });
    }
    for (const p of produk) {
      const exists = await prisma.product.findFirst({
        where: { nama: p.nama, categoryId: category.id },
      });
      if (!exists) {
        await prisma.product.create({
          data: {
            categoryId: category.id,
            nama: p.nama,
            harga: p.harga,
            deskripsi: p.deskripsi ?? null,
            stok: p.stok,
            aktif: p.aktif ?? true,
            fotoUrl: null,
          },
        });
      }
    }
  }
}

// Pengaturan contoh hanya mengisi baris yang masih kosong; tidak menimpa isian pemilik.
async function seedPengaturanContoh() {
  const row = await prisma.pengaturanToko.findUnique({ where: { id: 1 } });
  const kosong =
    !row ||
    [
      row.namaToko,
      row.alamatAmbil,
      row.jamAmbil,
      row.whatsapp,
      row.bankNama,
      row.bankNoRekening,
      row.bankAtasNama,
      row.qrisUrl,
      row.teksSetelahPesan,
      row.logoUrl,
      row.bannerUrl,
    ].every((v) => v === null);
  if (!kosong) return;
  const data = {
    namaToko: "Toko Pastry",
    alamatAmbil: "Jl. Contoh No. 1, Bogor",
    jamAmbil: "Setiap hari 08.00 sampai 17.00 WIB",
    whatsapp: "6281234567890",
    bankNama: "Bank Contoh",
    bankNoRekening: "1234567890",
    bankAtasNama: "Toko Pastry",
  };
  await prisma.pengaturanToko.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
}

async function seedOrders() {
  const products = await prisma.product.findMany();
  const bomboloni = products.find((p) => p.nama === "Bomboloni Vanilla");
  const regular = products.filter((p) => p.aktif);
  const now = new Date();
  const codes = new Set<string>();
  const orders: Prisma.OrderCreateInput[] = [];

  const TOTAL = 70;
  for (let i = 0; i < TOTAL; i++) {
    // Beberapa pesanan dipastikan hari ini & kemarin.
    const daysAgo = i < 5 ? 0 : i < 9 ? 1 : rand(2, 29);
    const createdAt = orderTime(daysAgo, now);
    const ageDays = (now.getTime() - createdAt.getTime()) / 86_400_000;
    const status = pickStatus(ageDays);
    const updatedAt =
      status === "BARU"
        ? createdAt
        : new Date(
            Math.min(
              now.getTime(),
              createdAt.getTime() + rand(1, 5) * 3600_000,
            ),
          );

    const pool = [...regular];
    const chosen: typeof products = [];
    const count = rand(1, 4);
    // Pesanan lama kadang memuat Bomboloni Vanilla (kini nonaktif).
    if (bomboloni && ageDays > 7 && Math.random() < 0.2) chosen.push(bomboloni);
    while (chosen.length < count && pool.length > 0) {
      chosen.push(pool.splice(rand(0, pool.length - 1), 1)[0]);
    }

    const items = chosen.map((p) => ({
      productId: p.id,
      qty: rand(1, 6),
      hargaSatuan: p.harga,
    }));
    const total = items.reduce((sum, it) => sum + it.qty * it.hargaSatuan, 0);

    let kode = generateOrderCode();
    while (codes.has(kode)) kode = generateOrderCode();
    codes.add(kode);

    orders.push({
      kode,
      namaPembeli: pick(NAMA),
      noHp: noHp(),
      catatan: Math.random() < 0.35 ? pick(CATATAN) : null,
      status,
      total,
      createdAt,
      updatedAt,
      items: {
        create: items.map((it) => ({
          qty: it.qty,
          hargaSatuan: it.hargaSatuan,
          product: { connect: { id: it.productId } },
        })),
      },
    });
  }

  // Stok TIDAK dikurangi: pesanan contoh adalah data historis.
  await prisma.$transaction(orders.map((data) => prisma.order.create({ data })));
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
