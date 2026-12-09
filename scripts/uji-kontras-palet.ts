// Uji kontras preset warna aksen (WCAG 2.x). Tanpa DB.
// Jalankan: corepack pnpm exec tsx scripts/uji-kontras-palet.ts
import { PRESET_AKSEN, WARNA_TETAP, kontras } from "@/lib/pengaturan/tema";

const PUTIH = "#FFFFFF";
const MIN_TEKS = 4.5;
const MIN_UI = 3; // indikator fokus/komponen non-teks

let gagal = 0;
function cek(nama: string, nilai: number, min: number) {
  const ok = nilai >= min;
  if (!ok) gagal++;
  console.log(`  ${ok ? "OK  " : "GAGAL"} ${nama}: ${nilai.toFixed(2)} (min ${min})`);
}

// Warna tetap lebih dulu.
console.log("Warna tetap");
cek("teks/permukaan", kontras(WARNA_TETAP.teks, WARNA_TETAP.permukaan), MIN_TEKS);
cek("teks/latar", kontras(WARNA_TETAP.teks, WARNA_TETAP.latar), MIN_TEKS);
cek("teksSekunder/permukaan", kontras(WARNA_TETAP.teksSekunder, WARNA_TETAP.permukaan), MIN_TEKS);
cek("teksSekunder/latar", kontras(WARNA_TETAP.teksSekunder, WARNA_TETAP.latar), MIN_TEKS);
cek("putih/teks (tombol utama)", kontras(PUTIH, WARNA_TETAP.teks), MIN_TEKS);

for (const p of PRESET_AKSEN) {
  console.log(`${p.key} (${p.aksen})`);
  cek("putih/aksen", kontras(PUTIH, p.aksen), MIN_TEKS);
  cek("putih/aksenHover", kontras(PUTIH, p.aksenHover), MIN_TEKS);
  cek("teksAksen/permukaan", kontras(p.teksAksen, WARNA_TETAP.permukaan), MIN_TEKS);
  cek("teksAksen/latar", kontras(p.teksAksen, WARNA_TETAP.latar), MIN_TEKS);
  cek("pilTeks/pilLatar", kontras(p.pilTeks, p.pilLatar), MIN_TEKS);
  cek("aksen/latar (outline fokus)", kontras(p.aksen, WARNA_TETAP.latar), MIN_UI);
  cek("aksen/permukaan (outline fokus)", kontras(p.aksen, WARNA_TETAP.permukaan), MIN_UI);
}

const keys = PRESET_AKSEN.map((p) => p.key);
if (new Set(keys).size !== keys.length || keys[0] !== "kerak") {
  gagal++;
  console.log("GAGAL: key preset harus unik dan 'kerak' pertama (default)");
}
for (const p of PRESET_AKSEN) {
  for (const w of [p.aksen, p.aksenHover, p.teksAksen, p.pilLatar, p.pilTeks]) {
    if (!/^#[0-9A-F]{6}$/.test(w)) {
      gagal++;
      console.log(`GAGAL: format hex tidak valid di ${p.key}: ${w}`);
    }
  }
}

if (gagal > 0) {
  console.error(`\n${gagal} pemeriksaan gagal.`);
  process.exit(1);
}
console.log("\nSemua pemeriksaan kontras lulus.");
