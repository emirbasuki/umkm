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
export async function validateFoto(file: File): Promise<FotoResult> {
  if (file.size === 0 || file.size > MAX_FOTO_BYTES) {
    return { ok: false, message: "Ukuran foto maksimal 2 MB." };
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_FOTO_BYTES) {
    return { ok: false, message: "Ukuran foto maksimal 2 MB." };
  }
  const type = detectImageType(buffer);
  if (!type) return { ok: false, message: "Format foto harus JPG, PNG, atau WEBP." };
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
