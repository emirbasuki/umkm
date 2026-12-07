import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Storage } from "./types";

const URL_PREFIX = "/uploads/produk/";
const SAFE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function createLocalStorage(): Storage {
  const dir = path.join(process.cwd(), "public", "uploads", "produk");
  return {
    async put(key, data) {
      const name = path.basename(key);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, name), data);
      return `${URL_PREFIX}${name}`;
    },
    async remove(url) {
      if (!url.startsWith(URL_PREFIX)) return;
      const name = url.slice(URL_PREFIX.length);
      if (!SAFE_NAME.test(name)) return;
      try {
        await unlink(path.join(dir, name));
      } catch {
        // file sudah tidak ada
      }
    },
  };
}
