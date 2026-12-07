import { createClient } from "@supabase/supabase-js";
import type { Storage } from "./types";

const SAFE_KEY = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function createSupabaseStorage(opts: {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}): Storage {
  const client = createClient(opts.url, opts.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const base = opts.url.replace(/\/+$/, "");
  const publicPrefix = `${base}/storage/v1/object/public/${opts.bucket}/`;

  return {
    async put(key, data, contentType) {
      const { error } = await client.storage
        .from(opts.bucket)
        .upload(key, data, { contentType, upsert: false, cacheControl: "31536000" });
      if (error) throw new Error(`Upload ke storage gagal: ${error.message}`);
      return client.storage.from(opts.bucket).getPublicUrl(key).data.publicUrl;
    },
    async remove(url) {
      if (!url.startsWith(publicPrefix)) return;
      let key: string;
      try {
        key = decodeURIComponent(url.slice(publicPrefix.length));
      } catch {
        return; // URL tidak valid; abaikan
      }
      if (!SAFE_KEY.test(key)) return;
      const { error } = await client.storage.from(opts.bucket).remove([key]);
      if (error) throw new Error(`Hapus dari storage gagal: ${error.message}`);
    },
  };
}
