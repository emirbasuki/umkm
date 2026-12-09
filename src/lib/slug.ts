export const SLUG_MAX = 60;
export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Alamat URL dari nama kategori: tanpa diakritik, huruf kecil, pemisah "-".
export function slugify(nama: string): string {
  const slug = nama
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " dan ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
  return slug || "kategori";
}
