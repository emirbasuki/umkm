import { isIP } from "node:net";

// Urutan header: x-vercel-forwarded-for -> x-real-ip -> x-forwarded-for.
// Aman di Vercel (header ditimpa platform), tetapi bisa dipalsukan klien di
// host lain yang tidak berada di belakang proxy tepercaya.
export function getClientIp(headers: Headers): string {
  for (const name of ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]) {
    const raw = headers.get(name);
    if (!raw) continue;
    const first = raw.split(",")[0]?.trim();
    if (first && isIP(first)) return first;
  }
  return "unknown";
}
