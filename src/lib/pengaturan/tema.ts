// Modul murni (tanpa server-only) agar bisa diuji lewat tsx dan dipakai client component.
// Latar dan teks toko TETAP; pemilik hanya memilih warna aksen dari preset di bawah.

export const WARNA_TETAP = {
  latar: "#F7F4EF", // latar halaman
  latarKontainer: "#EFEAE2", // di luar kontainer (desktop)
  permukaan: "#FFFDF9", // kartu
  borderKartu: "#ECE4D8",
  garis: "#E2D9CD",
  borderInput: "#CBBFB2",
  teks: "#231C17", // teks utama dan tombol utama (espresso)
  teksSekunder: "#5E5249",
} as const;

export const AKSEN_DEFAULT = "kerak";

export type PresetAksen = {
  key: string;
  label: string;
  /** Latar tombol/badge aksen; teks di atasnya selalu putih. */
  aksen: string;
  /** Latar tombol aksen saat hover (lebih gelap; teks putih). */
  aksenHover: string;
  /** Aksen sebagai warna TEKS di latar terang (label "Tinggal N"). */
  teksAksen: string;
  /** Pil status: latar terang dan teks gelap. */
  pilLatar: string;
  pilTeks: string;
};

export const PRESET_AKSEN = [
  { key: "kerak", label: "Kerak", aksen: "#B84A1C", aksenHover: "#9C3D15", teksAksen: "#9C3D15", pilLatar: "#F3DED3", pilTeks: "#7A2F0F" },
  { key: "bata", label: "Bata", aksen: "#A2362B", aksenHover: "#8F2E24", teksAksen: "#8F2E24", pilLatar: "#F5DAD6", pilTeks: "#6E211A" },
  { key: "zaitun", label: "Zaitun", aksen: "#4F6B2E", aksenHover: "#455E28", teksAksen: "#455E28", pilLatar: "#E4EAD3", pilTeks: "#34481D" },
  { key: "hutan", label: "Hutan", aksen: "#2E6B3F", aksenHover: "#285D37", teksAksen: "#285D37", pilLatar: "#D8EADB", pilTeks: "#1D4429" },
  { key: "laut", label: "Laut", aksen: "#2B5797", aksenHover: "#264D86", teksAksen: "#264D86", pilLatar: "#D9E4F5", pilTeks: "#1B3B6B" },
  { key: "plum", label: "Plum", aksen: "#6B3FA0", aksenHover: "#5F3790", teksAksen: "#5F3790", pilLatar: "#E8DDF4", pilTeks: "#472872" },
  { key: "espresso", label: "Espresso", aksen: "#231C17", aksenHover: "#3B322C", teksAksen: "#231C17", pilLatar: "#E6DED3", pilTeks: "#231C17" },
] as const satisfies readonly PresetAksen[];

export type KeyAksen = (typeof PRESET_AKSEN)[number]["key"];

export const KEY_AKSEN = PRESET_AKSEN.map((p) => p.key) as [KeyAksen, ...KeyAksen[]];

export function isKeyAksen(v: unknown): v is KeyAksen {
  return typeof v === "string" && PRESET_AKSEN.some((p) => p.key === v);
}

// Key tak dikenal (mis. data lama) jatuh ke aksen default.
export function getPresetAksen(key: string | null | undefined): PresetAksen {
  return PRESET_AKSEN.find((p) => p.key === key) ?? PRESET_AKSEN[0];
}

// Variabel CSS untuk dipasang inline di wrapper toko: style={aksenCssVars(key)}.
export function aksenCssVars(key: string | null | undefined): Record<string, string> {
  const p = getPresetAksen(key);
  return {
    "--aksen": p.aksen,
    "--aksen-hover": p.aksenHover,
    "--teks-aksen": p.teksAksen,
    "--pil-latar": p.pilLatar,
    "--pil-teks": p.pilTeks,
  };
}

function luminansi(hex: string): number {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

// Rasio kontras WCAG 2.x antara dua warna "#RRGGBB".
export function kontras(a: string, b: string): number {
  const x = luminansi(a);
  const y = luminansi(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
