-- CreateTable: pengaturan toko (singleton, selalu id = 1)
CREATE TABLE "pengaturan_toko" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nama_toko" VARCHAR(60),
    "alamat_ambil" VARCHAR(200),
    "jam_ambil" VARCHAR(100),
    "whatsapp" VARCHAR(15),
    "bank_nama" VARCHAR(50),
    "bank_no_rekening" VARCHAR(20),
    "bank_atas_nama" VARCHAR(100),
    "qris_url" TEXT,
    "teks_setelah_pesan" VARCHAR(500),
    "logo_url" TEXT,
    "banner_url" TEXT,
    "warna_aksen" VARCHAR(20) NOT NULL DEFAULT 'kerak',
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pengaturan_toko_pkey" PRIMARY KEY ("id")
);

-- CHECK constraint manual
ALTER TABLE "pengaturan_toko" ADD CONSTRAINT "pengaturan_toko_singleton_check" CHECK ("id" = 1);
ALTER TABLE "pengaturan_toko" ADD CONSTRAINT "pengaturan_toko_whatsapp_check" CHECK ("whatsapp" IS NULL OR "whatsapp" ~ '^62[0-9]{8,13}$');
ALTER TABLE "pengaturan_toko" ADD CONSTRAINT "pengaturan_toko_bank_no_rekening_check" CHECK ("bank_no_rekening" IS NULL OR "bank_no_rekening" ~ '^[0-9]{6,20}$');
ALTER TABLE "pengaturan_toko" ADD CONSTRAINT "pengaturan_toko_warna_aksen_check" CHECK ("warna_aksen" ~ '^[a-z]{1,20}$');

-- Baris tunggal; semua kolom opsional kosong sampai pemilik mengisinya.
INSERT INTO "pengaturan_toko" ("id", "updated_at") VALUES (1, now()) ON CONFLICT ("id") DO NOTHING;
