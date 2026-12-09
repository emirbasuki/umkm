// Penyamaran data pembeli untuk halaman status publik.
function grapheme(s: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("id", { granularity: "grapheme" });
    return Array.from(seg.segment(s), (x) => x.segment);
  }
  return Array.from(s);
}

export function maskNama(nama: string): string {
  const g = grapheme(nama.trim());
  const awal = g.length <= 2 ? g.slice(0, 1) : g.slice(0, 2);
  return `${awal.join("")}**`;
}

export function maskHp(noHp: string): string {
  const digits = noHp.replace(/\D/g, "");
  if (digits.length < 8) return "****";
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`;
}
