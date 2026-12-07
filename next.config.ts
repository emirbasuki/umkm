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
    // Foto maks. 2 MB + overhead form. 4 MB tetap di bawah batas body 4,5 MB Vercel;
    // file lebih besar dari 2 MB ditolak ramah di klien dan di server action.
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    remotePatterns: supabaseRemotePatterns(),
  },
};

export default nextConfig;
