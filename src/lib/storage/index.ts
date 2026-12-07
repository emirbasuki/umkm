import "server-only";
import { z } from "zod";
import { createLocalStorage } from "./local";
import { createSupabaseStorage } from "./supabase";
import type { Storage } from "./types";

const envSchema = z.object({
  STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_BUCKET: z.string().min(1).default("produk"),
});

let cached: Storage | undefined;

// Validasi env dilakukan saat dipanggil (upload), bukan saat build.
export function getStorage(): Storage {
  if (cached) return cached;
  const env = envSchema.parse({
    STORAGE_DRIVER: process.env.STORAGE_DRIVER || undefined,
    SUPABASE_URL: process.env.SUPABASE_URL || undefined,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    SUPABASE_BUCKET: process.env.SUPABASE_BUCKET || undefined,
  });

  if (env.STORAGE_DRIVER === "supabase") {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("STORAGE_DRIVER=supabase membutuhkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.");
    }
    cached = createSupabaseStorage({
      url: env.SUPABASE_URL,
      serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
      bucket: env.SUPABASE_BUCKET,
    });
  } else {
    if (process.env.VERCEL) {
      throw new Error("STORAGE_DRIVER=local tidak didukung di Vercel; gunakan supabase.");
    }
    cached = createLocalStorage();
  }
  return cached;
}
