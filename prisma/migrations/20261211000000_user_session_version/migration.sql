-- AlterTable: versi sesi, dinaikkan saat password diganti agar sesi lain tidak berlaku lagi.
ALTER TABLE "users" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;

-- CHECK constraint manual
ALTER TABLE "users" ADD CONSTRAINT "users_session_version_check" CHECK ("session_version" >= 0);
