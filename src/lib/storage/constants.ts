// Modul konstanta murni (tanpa sharp/server-only); aman diimpor dari client component.
export const MAX_FOTO_BYTES = 2 * 1024 * 1024;
// Logo/banner/QRIS. Sedikit di bawah bodySizeLimit server action (4mb) agar overhead
// multipart tidak membuat request ditolak sebelum validasi.
export const MAX_GAMBAR_PENGATURAN_BYTES = 4_000_000;
