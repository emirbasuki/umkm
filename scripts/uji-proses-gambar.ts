// Uji pipeline gambar processGambar (produk/logo/banner/qris) dengan gambar sintetis. Tanpa DB.
// Jalankan: corepack pnpm exec tsx scripts/uji-proses-gambar.ts
import sharp from "sharp";
import { detectImageType, processGambar, validateFoto, type JenisGambar } from "@/lib/storage/image";
import { MAX_FOTO_BYTES, MAX_GAMBAR_PENGATURAN_BYTES } from "@/lib/storage/constants";

let gagal = 0;
function cek(nama: string, kondisi: boolean, rinci?: unknown) {
  if (!kondisi) gagal++;
  console.log(`${kondisi ? "OK   " : "GAGAL"} ${nama}${kondisi || rinci === undefined ? "" : ` -> ${JSON.stringify(rinci)}`}`);
}

async function png(w: number, h: number, rgba: { r: number; g: number; b: number; alpha: number } = { r: 200, g: 40, b: 40, alpha: 1 }) {
  return sharp({ create: { width: w, height: h, channels: 4, background: rgba } }).png().toBuffer();
}
async function jpg(w: number, h: number, orientation?: number) {
  let s = sharp({ create: { width: w, height: h, channels: 3, background: { r: 30, g: 120, b: 200 } } }).jpeg();
  if (orientation) s = s.withMetadata({ orientation });
  return s.toBuffer();
}
async function info(buf: Buffer) {
  const m = await sharp(buf).metadata();
  return { format: m.format, w: m.width ?? 0, h: m.height ?? 0, alpha: !!m.hasAlpha, exif: !!m.exif };
}
async function proses(buf: Buffer, jenis: JenisGambar) {
  const r = await processGambar(buf, jenis);
  if (!r.ok) return { r, i: null };
  return { r, i: await info(r.buffer) };
}

async function main() {
  // Produk
  {
    const { r, i } = await proses(await jpg(3000, 2000), "produk");
    cek("produk: WEBP, sisi maks 1200", r.ok && r.contentType === "image/webp" && i?.format === "webp" && Math.max(i.w, i.h) === 1200, i);
    cek("produk: nama .webp", r.ok && r.filename.endsWith(".webp"));
  }

  // Logo
  {
    const trans = await png(1000, 800, { r: 10, g: 10, b: 10, alpha: 0.5 });
    const { r, i } = await proses(trans, "logo");
    cek("logo: WEBP sisi maks 512", r.ok && i?.format === "webp" && Math.max(i.w, i.h) === 512, i);
    cek("logo: alpha dipertahankan", !!i?.alpha, i);
    const kecil = await proses(await png(100, 80), "logo");
    cek("logo: tidak diperbesar", kecil.i?.w === 100 && kecil.i?.h === 80, kecil.i);
  }

  // Banner
  {
    const lebar = await proses(await jpg(3000, 1500), "banner");
    cek("banner: WEBP lebar maks 1920", lebar.r.ok && lebar.i?.format === "webp" && lebar.i.w === 1920, lebar.i);
    cek("banner: 799 px ditolak", !(await processGambar(await jpg(799, 500), "banner")).ok);
    const pas = await processGambar(await jpg(800, 400), "banner");
    cek("banner: 800 px diterima", pas.ok);
    const putar = await processGambar(await jpg(1000, 400, 6), "banner");
    cek("banner: lebar dihitung setelah rotasi EXIF (1000x400 orientasi 6 -> lebar 400, ditolak)", !putar.ok);
    const tinggiBesar = await proses(await jpg(2000, 4000), "banner");
    cek("banner: sisi maks 1920 (portrait)", tinggiBesar.r.ok && Math.max(tinggiBesar.i!.w, tinggiBesar.i!.h) === 1920, tinggiBesar.i);
  }

  // QRIS
  {
    const trans = await png(600, 600, { r: 0, g: 0, b: 0, alpha: 0 });
    const { r, i } = await proses(trans, "qris");
    cek("qris: PNG, tanpa alpha (diratakan)", r.ok && r.contentType === "image/png" && i?.format === "png" && !i.alpha, i);
    cek("qris: nama .png", r.ok && r.filename.endsWith(".png"));
    if (r.ok) {
      const { data } = await sharp(r.buffer).raw().toBuffer({ resolveWithObject: true });
      cek("qris: piksel transparan menjadi putih", data[0] === 255 && data[1] === 255 && data[2] === 255, Array.from(data.subarray(0, 3)));
    }
    cek("qris: sisi < 300 ditolak", !(await processGambar(await png(299, 800), "qris")).ok);
    cek("qris: 300 diterima", (await processGambar(await png(300, 300), "qris")).ok);
    const besar = await proses(await png(2400, 2000), "qris");
    cek("qris: maks 1200", Math.max(besar.i!.w, besar.i!.h) === 1200, besar.i);
    const tanpaPerbesar = await proses(await png(500, 400), "qris");
    cek("qris: tanpa pembesaran", tanpaPerbesar.i?.w === 500 && tanpaPerbesar.i?.h === 400, tanpaPerbesar.i);
    // Lossless: piksel tajam (pola catur) tidak berubah.
    const raw = Buffer.alloc(400 * 400 * 3);
    for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) raw.fill(((x >> 2) + (y >> 2)) % 2 ? 255 : 0, (y * 400 + x) * 3, (y * 400 + x) * 3 + 3);
    const catur = await sharp(raw, { raw: { width: 400, height: 400, channels: 3 } }).png().toBuffer();
    const hasil = await processGambar(catur, "qris");
    if (hasil.ok) {
      const a = await sharp(catur).removeAlpha().raw().toBuffer();
      const b = await sharp(hasil.buffer).removeAlpha().raw().toBuffer();
      cek("qris: lossless (piksel identik)", a.equals(b));
    } else cek("qris: lossless", false, hasil);
  }

  // Metadata (EXIF) tidak terbawa
  {
    const withExif = await sharp({ create: { width: 900, height: 900, channels: 3, background: "#888" } })
      .jpeg()
      .withExifMerge({ IFD0: { Copyright: "rahasia" } })
      .toBuffer();
    cek("input memang berEXIF", (await info(withExif)).exif);
    for (const j of ["produk", "logo", "banner", "qris"] as const) {
      const { i } = await proses(withExif, j);
      cek(`${j}: tanpa EXIF di output`, !!i && !i.exif, i);
    }
  }

  // Rusak / bukan gambar
  {
    const sampah = Buffer.from("ini bukan gambar sama sekali");
    cek("detectImageType menolak teks", detectImageType(sampah) === null);
    const f = new File([new Uint8Array(sampah)], "x.png", { type: "image/png" });
    const v = await validateFoto(f, MAX_GAMBAR_PENGATURAN_BYTES);
    cek("validateFoto menolak non-gambar walau MIME png", !v.ok);
    const potong = (await jpg(900, 900)).subarray(0, 40);
    cek("gambar terpotong -> gagal terkendali", !(await processGambar(potong, "logo")).ok);
  }

  // Batas ukuran
  {
    const besar = new File([new Uint8Array(MAX_FOTO_BYTES + 1)], "b.jpg", { type: "image/jpeg" });
    const v = await validateFoto(besar);
    cek("produk > 2 MB ditolak", !v.ok && v.message.includes("2 MB"), v);
    const v2 = await validateFoto(besar, MAX_GAMBAR_PENGATURAN_BYTES);
    cek("pengaturan: 2 MB + 1 lolos batas ukuran (gagal format, bukan ukuran)", !v2.ok && !v2.message.includes("Ukuran"), v2);
    const f3 = new File([new Uint8Array(MAX_GAMBAR_PENGATURAN_BYTES + 1)], "b.jpg", { type: "image/jpeg" });
    const v3 = await validateFoto(f3, MAX_GAMBAR_PENGATURAN_BYTES);
    cek("pengaturan > 4 MB ditolak", !v3.ok && v3.message.includes("4 MB"), v3);
    const kosong = await validateFoto(new File([], "k.jpg"), MAX_GAMBAR_PENGATURAN_BYTES);
    cek("file kosong ditolak", !kosong.ok);
  }

  if (gagal > 0) {
    console.error(`\n${gagal} pemeriksaan gagal.`);
    process.exit(1);
  }
  console.log("\nSemua pemeriksaan gambar lulus.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
