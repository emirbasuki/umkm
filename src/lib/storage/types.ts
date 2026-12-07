export interface Storage {
  /** Simpan file; kembalikan URL publik. */
  put(key: string, data: Buffer, contentType: string): Promise<string>;
  /** Hapus berdasarkan URL publik (best-effort; URL asing diabaikan). */
  remove(url: string): Promise<void>;
}
