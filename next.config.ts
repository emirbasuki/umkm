import type { NextConfig } from "next";

// Izinkan next/image memuat foto dari Supabase Storage hanya jika SUPABASE_URL terisi.
function supabaseRemotePatterns(): NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
> {
  const raw = process.env.SUPABASE_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol === "http:" ? "http" : "https",
        hostname: url.hostname,
        ...(url.port ? { port: url.port } : {}),
        pathname: "/storage/v1/object/public/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  experimental: {
    // Batas body server action. Foto produk maks. 2 MB (MAX_FOTO_BYTES); logo/banner/QRIS
    // maks. 4.000.000 byte (MAX_GAMBAR_PENGATURAN_BYTES). "4mb" (= 4 MiB) memberi ruang
    // untuk overhead multipart dan tetap di bawah batas body 4,5 MB Vercel. File yang
    // melebihi batas per jenis ditolak ramah di klien dan di server action.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: supabaseRemotePatterns(),
  },
};

export default nextConfig;
