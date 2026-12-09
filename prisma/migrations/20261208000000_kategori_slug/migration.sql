-- AlterTable: kolom slug (sementara nullable agar baris lama bisa diisi)
ALTER TABLE "categories" ADD COLUMN "slug" TEXT;

-- Backfill dari nama, berurutan menurut id agar hasil deterministik.
-- Slug dasar: huruf Latin berdiakritik umum dilatinkan lewat translate() (huruf besar
-- diganti sebelum lower() karena lower() bergantung locale), "&" -> "dan", huruf kecil,
-- non a-z0-9 -> "-", rapikan "-", maks 60. Kosong -> 'kategori'.
-- Catatan: karakter di luar daftar translate() bisa menghasilkan slug yang berbeda dari
-- slugify TS (src/lib/slug.ts); slug akan diperbaiki saat kategori disimpan ulang.
-- Jika slug sudah dipakai baris yang telah diproses, dicoba "<dasar>-2", "-3", dst.
-- (dasar dipotong agar total <= 60 dan tidak berakhir "-").
DO $$
DECLARE
  r RECORD;
  dasar TEXT;
  kandidat TEXT;
  n INT;
BEGIN
  FOR r IN SELECT "id", "nama" FROM "categories" ORDER BY "id" LOOP
    dasar := lower(translate(
      replace(r."nama", '&', ' dan '),
      'àáâãäåèéêëìíîïòóôõöùúûüýÿñçÀÁÂÃÄÅÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÝŸÑÇ',
      'aaaaaaeeeeiiiiooooouuuuyyncAAAAAAEEEEIIIIOOOOOUUUUYYNC'
    ));
    dasar := regexp_replace(dasar, '[^a-z0-9]+', '-', 'g');
    dasar := trim(both '-' from dasar);
    dasar := rtrim(left(dasar, 60), '-');
    IF dasar = '' THEN
      dasar := 'kategori';
    END IF;

    kandidat := dasar;
    n := 1;
    WHILE EXISTS (SELECT 1 FROM "categories" WHERE "slug" = kandidat) LOOP
      n := n + 1;
      kandidat := rtrim(left(dasar, 59 - length(n::text)), '-') || '-' || n::text;
    END LOOP;

    UPDATE "categories" SET "slug" = kandidat WHERE "id" = r."id";
  END LOOP;
END $$;

ALTER TABLE "categories" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CHECK constraint manual
ALTER TABLE "categories" ADD CONSTRAINT "categories_slug_format_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
