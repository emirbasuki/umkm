import "server-only";
import { getStorage } from "./index";
import { MAX_FOTO_BYTES, MAX_GAMBAR_PENGATURAN_BYTES } from "./constants";
import { type JenisGambar, processGambar, validateFoto } from "./image";

export type UploadHasil = { error: string } | { url: string };

// Validasi (ukuran + magic bytes) -> proses sesuai jenis -> unggah ke storage.
export async function uploadGambar(file: File, jenis: JenisGambar): Promise<UploadHasil> {
  const maks = jenis === "produk" ? MAX_FOTO_BYTES : MAX_GAMBAR_PENGATURAN_BYTES;
  const valid = await validateFoto(file, maks);
  if (!valid.ok) return { error: valid.message };
  const processed = await processGambar(valid.buffer, jenis);
  if (!processed.ok) return { error: processed.message };
  try {
    const url = await getStorage().put(processed.filename, processed.buffer, processed.contentType);
    return { url };
  } catch (e) {
    console.error(`Upload gambar ${jenis} gagal:`, e);
    return { error: "Gambar gagal diunggah. Coba lagi." };
  }
}

// Foto produk dari field "foto"; tanpa file -> { url: null }.
export async function uploadFotoJikaAda(
  formData: FormData,
): Promise<{ error: string } | { url: string | null }> {
  const file = formData.get("foto");
  if (!(file instanceof File) || file.size === 0) return { url: null };
  const hasil = await uploadGambar(file, "produk");
  return "error" in hasil ? hasil : { url: hasil.url };
}

export async function hapusFotoBestEffort(url: string | null | undefined): Promise<void> {
  if (!url) return;
  try {
    await getStorage().remove(url);
  } catch {
    // best-effort; file yatim tidak memengaruhi data
  }
}
