// Uji validasi pengaturan toko, deskripsi produk, dan akun. Tanpa DB.
// Jalankan: corepack pnpm exec tsx scripts/uji-validasi-pengaturan.ts
import { aksenSchema, infoTokoSchema, normalisasiWhatsapp } from "@/lib/validation/pengaturan";
import { parseProdukForm } from "@/lib/validation/produk";
import { gantiEmailSchema, gantiPasswordSchema } from "@/lib/validation/akun";
import { bersihkanTeks } from "@/lib/validation/teks";

let gagal = 0;
function cek(nama: string, kondisi: boolean, rinci?: unknown) {
  if (!kondisi) gagal++;
  console.log(`${kondisi ? "OK   " : "GAGAL"} ${nama}${kondisi || rinci === undefined ? "" : ` -> ${JSON.stringify(rinci)}`}`);
}

const dasar = {
  namaToko: "Toko A",
  alamatAmbil: "",
  jamAmbil: "",
  whatsapp: "",
  bankNama: "",
  bankNoRekening: "",
  bankAtasNama: "",
  teksSetelahPesan: "",
};
const parse = (o: Partial<typeof dasar>) => infoTokoSchema.safeParse({ ...dasar, ...o });
const errPaths = (r: ReturnType<typeof parse>) =>
  r.success ? [] : r.error.issues.map((i) => String(i.path[0]));

// Normalisasi WhatsApp
cek("WA 0812... -> 62812...", normalisasiWhatsapp("081234567890") === "6281234567890");
cek("WA +62 812-3456-7890", normalisasiWhatsapp("+62 812-3456-7890") === "6281234567890");
cek("WA (0812) 345 678 90", normalisasiWhatsapp("(0812) 345 678 90") === "62812345678" + "90");
{
  const r = parse({ whatsapp: "081234567890" });
  cek("WA valid tersimpan 62...", r.success && r.data.whatsapp === "6281234567890", r);
}
cek("WA kosong -> null", (() => { const r = parse({}); return r.success && r.data.whatsapp === null; })());
cek("WA huruf ditolak", errPaths(parse({ whatsapp: "08abc" })).includes("whatsapp"));
cek("WA terlalu pendek ditolak", errPaths(parse({ whatsapp: "0812" })).includes("whatsapp"));
cek("WA terlalu panjang ditolak", errPaths(parse({ whatsapp: "6281234567890123" })).includes("whatsapp"));

// Nama toko
cek("nama toko wajib", errPaths(parse({ namaToko: "   " })).includes("namaToko"));
cek("nama toko 60 lolos", parse({ namaToko: "a".repeat(60) }).success);
cek("nama toko 61 ditolak", errPaths(parse({ namaToko: "a".repeat(61) })).includes("namaToko"));
{
  const r = parse({ namaToko: "  Toko\tB\nbaris  " });
  cek("nama toko satu baris, trim", r.success && r.data.namaToko === "Toko B baris", r);
}

// Alamat, jam, teks
cek("alamat 200 lolos", parse({ alamatAmbil: "a".repeat(200) }).success);
cek("alamat 201 ditolak", errPaths(parse({ alamatAmbil: "a".repeat(201) })).includes("alamatAmbil"));
cek("jam 101 ditolak", errPaths(parse({ jamAmbil: "a".repeat(101) })).includes("jamAmbil"));
cek("teks 500 lolos", parse({ teksSetelahPesan: "a".repeat(500) }).success);
cek("teks 501 ditolak", errPaths(parse({ teksSetelahPesan: "a".repeat(501) })).includes("teksSetelahPesan"));
{
  const r = parse({ teksSetelahPesan: "baris1\r\nbaris2\u0000\u0007x" });
  cek("teks: CRLF -> LF, kontrol dibuang", r.success && r.data.teksSetelahPesan === "baris1\nbaris2x", r);
}
{
  const r = parse({ alamatAmbil: "   " });
  cek("alamat spasi saja -> null", r.success && r.data.alamatAmbil === null, r);
}

// Rekening: all-or-none
cek("bank kosong semua lolos", parse({}).success);
{
  const r = parse({ bankNama: "BCA", bankNoRekening: "1234-5678 90", bankAtasNama: "Budi" });
  cek("bank lengkap lolos, rekening dinormalisasi", r.success && r.data.bankNoRekening === "1234567890", r);
}
{
  const r = parse({ bankNama: "BCA" });
  const p = errPaths(r);
  cek("bank sebagian ditolak (rekening & atas nama)", p.includes("bankNoRekening") && p.includes("bankAtasNama") && !p.includes("bankNama"), p);
}
{
  const r = parse({ bankNama: "BCA", bankNoRekening: "12345", bankAtasNama: "Budi" });
  cek("rekening 5 digit ditolak", errPaths(r).includes("bankNoRekening"));
}
{
  const r = parse({ bankNama: "BCA", bankNoRekening: "12a456", bankAtasNama: "Budi" });
  cek("rekening non-angka ditolak", errPaths(r).includes("bankNoRekening"));
}
{
  const r = parse({ bankNama: "BCA", bankNoRekening: "1".repeat(21), bankAtasNama: "Budi" });
  cek("rekening 21 digit ditolak", errPaths(r).includes("bankNoRekening"));
}
{
  const r = parse({ bankNama: "B".repeat(51), bankNoRekening: "123456", bankAtasNama: "Budi" });
  cek("nama bank 51 ditolak", errPaths(r).includes("bankNama"));
}

// Aksen
cek("aksen kerak lolos", aksenSchema.safeParse({ warnaAksen: "kerak" }).success);
cek("aksen tak dikenal ditolak", !aksenSchema.safeParse({ warnaAksen: "merah-muda" }).success);
cek("aksen hex mentah ditolak", !aksenSchema.safeParse({ warnaAksen: "#ff0000" }).success);
cek("aksen kosong ditolak", !aksenSchema.safeParse({ warnaAksen: "" }).success);

// Deskripsi produk (maks 150)
function produk(deskripsi: string) {
  const fd = new FormData();
  fd.set("nama", "Roti");
  fd.set("categoryId", "1");
  fd.set("harga", "1000");
  fd.set("stok", "1");
  fd.set("deskripsi", deskripsi);
  return parseProdukForm(fd).parsed;
}
{
  const r = produk("a".repeat(150));
  cek("deskripsi 150 lolos", r.success);
  cek("deskripsi 151 ditolak", !produk("a".repeat(151)).success);
  const k = produk("");
  cek("deskripsi kosong -> null", k.success && k.data.deskripsi === null, k);
  const c = produk("satu\r\ndua\u0001");
  cek("deskripsi CRLF -> LF, kontrol dibuang", c.success && c.data.deskripsi === "satu\ndua", c);
}
cek("bersihkanTeks satu baris", bersihkanTeks("a\nb\tc", false) === "a b c");

// Ganti password
const gp = (o: Record<string, string>) =>
  gantiPasswordSchema.safeParse({ passwordLama: "lama-12345", passwordBaru: "baru-12345", konfirmasi: "baru-12345", ...o });
cek("ganti password valid", gp({}).success);
cek("password baru < 8 ditolak", !gp({ passwordBaru: "short", konfirmasi: "short" }).success);
cek("konfirmasi beda ditolak", !gp({ konfirmasi: "beda-12345" }).success);
cek("password baru sama dengan lama ditolak", !gp({ passwordBaru: "lama-12345", konfirmasi: "lama-12345" }).success);
cek("password baru > 72 byte ditolak", !gp({ passwordBaru: "a".repeat(73), konfirmasi: "a".repeat(73) }).success);
cek("password baru 72 byte lolos", gp({ passwordBaru: "a".repeat(72), konfirmasi: "a".repeat(72) }).success);
cek("password baru multibyte > 72 byte ditolak", !gp({ passwordBaru: "é".repeat(37), konfirmasi: "é".repeat(37) }).success);
cek("password lama kosong ditolak", !gp({ passwordLama: "" }).success);

// Ganti email
{
  const r = gantiEmailSchema.safeParse({ email: "  Admin@Contoh.COM ", password: "x" });
  cek("email trim + lowercase", r.success && r.data.email === "admin@contoh.com", r);
}
cek("email tak valid ditolak", !gantiEmailSchema.safeParse({ email: "bukan-email", password: "x" }).success);
cek("email > 254 ditolak", !gantiEmailSchema.safeParse({ email: `${"a".repeat(250)}@x.com`, password: "x" }).success);
cek("email: password wajib", !gantiEmailSchema.safeParse({ email: "a@b.com", password: "" }).success);

if (gagal > 0) {
  console.error(`\n${gagal} pemeriksaan gagal.`);
  process.exit(1);
}
console.log("\nSemua pemeriksaan validasi lulus.");
