// Modul murni (tanpa server-only) agar bisa diuji lewat tsx.
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_FOTO_BYTES } from "./constants";


export const MAX_SISI_PX = 1200;

export type ImageType = "jpg" | "png" | "webp";

export function detectImageType(buf: Buffer): ImageType | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export type FotoResult =
  | { ok: true; buffer: Buffer; type: ImageType }
  | { ok: false; message: string };

// MIME dan ekstensi dari browser diabaikan; hanya ukuran dan magic bytes.
export async function validateFoto(
  file: File,
  maxBytes: number = MAX_FOTO_BYTES,
): Promise<FotoResult> {
  const pesanUkuran = `Ukuran gambar maksimal ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  if (file.size === 0 || file.size > maxBytes) {
    return { ok: false, message: pesanUkuran };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0 || buffer.length > maxBytes) {
    return { ok: false, message: pesanUkuran };
  }
  const type = detectImageType(buffer);
  if (!type) return { ok: false, message: "Format gambar harus JPG, PNG, atau WEBP." };
  return { ok: true, buffer, type };
}

export type ProcessedFoto =
  | { ok: true; buffer: Buffer; filename: string; contentType: "image/webp" }
  | { ok: false; message: string };

// Auto-rotate (EXIF) lalu resize dan encode WEBP. sharp tidak menyalin metadata
// (EXIF/GPS) ke output secara default.
export async function processFoto(input: Buffer): Promise<ProcessedFoto> {
  try {
    const buffer = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: MAX_SISI_PX, height: MAX_SISI_PX, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    return { ok: true, buffer, filename: `${randomUUID()}.webp`, contentType: "image/webp" };
  } catch {
    return { ok: false, message: "Foto tidak dapat dibaca." };
  }
}

export type JenisGambar = "produk" | "logo" | "banner" | "qris";

export type ProcessedGambar =
  | { ok: true; buffer: Buffer; filename: string; contentType: "image/webp" | "image/png" }
  | { ok: false; message: string };

export const BANNER_LEBAR_MIN_PX = 800;
export const QRIS_SISI_MIN_PX = 300;

// Pipeline per jenis gambar. Selalu auto-rotate (EXIF) dan tanpa metadata di output.
//  - produk: WEBP q80, sisi maks 1200
//  - logo:   WEBP q90 (alpha dipertahankan), sisi maks 512
//  - banner: WEBP q80, sisi maks 1920; ditolak bila lebar < 800
//  - qris:   PNG lossless (agar kode tetap terbaca), diratakan ke putih, sisi maks 1200
//            tanpa memperbesar; ditolak bila sisi terpendek < 300
export async function processGambar(input: Buffer, jenis: JenisGambar): Promise<ProcessedGambar> {
  if (jenis === "produk") return processFoto(input);
  try {
    const dasar = sharp(input, { limitInputPixels: 40_000_000 }).rotate();
    // Dimensi setelah rotasi EXIF (orientasi 5-8 menukar lebar dan tinggi).
    const meta = await sharp(input, { limitInputPixels: 40_000_000 }).metadata();
    const tukar = (meta.orientation ?? 1) >= 5;
    const lebar = (tukar ? meta.height : meta.width) ?? 0;
    const tinggi = (tukar ? meta.width : meta.height) ?? 0;

    if (jenis === "banner") {
      if (lebar < BANNER_LEBAR_MIN_PX) {
        return { ok: false, message: `Lebar banner minimal ${BANNER_LEBAR_MIN_PX} piksel.` };
      }
      const buffer = await dasar
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      return { ok: true, buffer, filename: `${randomUUID()}.webp`, contentType: "image/webp" };
    }

    if (jenis === "logo") {
      const buffer = await dasar
        .resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 90 })
        .toBuffer();
      return { ok: true, buffer, filename: `${randomUUID()}.webp`, contentType: "image/webp" };
    }

    if (Math.min(lebar, tinggi) < QRIS_SISI_MIN_PX) {
      return { ok: false, message: `Gambar QRIS terlalu kecil (minimal ${QRIS_SISI_MIN_PX} piksel).` };
    }
    const buffer = await dasar
      .flatten({ background: "#ffffff" })
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer();
    return { ok: true, buffer, filename: `${randomUUID()}.png`, contentType: "image/png" };
  } catch {
    return { ok: false, message: "Gambar tidak dapat dibaca." };
  }
}
