import { z } from "zod";

// Karakter kontrol (kecuali \n, \t, \r yang ditangani terpisah), C1, dan pemisah baris/paragraf Unicode.
const KONTROL = new RegExp(
  "[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F-\\u009F\\u2028\\u2029]",
  "g",
);

// CRLF/CR -> LF, buang karakter kontrol. Satu baris: newline dan tab menjadi spasi.
export function bersihkanTeks(s: string, multiline: boolean): string {
  let t = s.replace(/\r\n?/g, "\n").replace(KONTROL, "");
  t = multiline ? t.replace(/\t/g, " ") : t.replace(/[\n\t]+/g, " ");
  return t.trim();
}

// String opsional: dibersihkan, dibatasi panjangnya; kosong -> null.
export function teksOpsional(max: number, pesanMaks: string, multiline = false) {
  return z
    .string()
    .transform((s) => bersihkanTeks(s, multiline))
    .pipe(z.string().max(max, pesanMaks))
    .transform((s): string | null => (s === "" ? null : s));
}
