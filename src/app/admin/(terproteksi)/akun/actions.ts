"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { signIn } from "@/auth";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { type ActionState, zodFieldErrors } from "@/lib/action-state";
import { consumeRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { gantiEmailSchema, gantiPasswordSchema } from "@/lib/validation/akun";

const VERIF_LIMIT = 5;
const VERIF_WINDOW_SEC = 15 * 60;
const PESAN_TERLALU_BANYAK = "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
const PESAN_PASSWORD_SALAH = "Password saat ini salah.";

const REDIRECT_MASUK_ULANG = "/admin/login?info=kredensial-diubah";

// Menerbitkan JWT baru (dengan sessionVersion terbaru) untuk perangkat ini lewat jalur login
// biasa, sehingga tidak ada jalur update sesi dari klien. Mengembalikan false bila gagal
// (mis. rate limit login); pemanggil lalu mengarahkan ke halaman masuk.
async function masukUlang(email: string, password: string): Promise<boolean> {
  try {
    await signIn("credentials", { email, password, redirect: false });
    return true;
  } catch (e) {
    console.error("Gagal menerbitkan sesi baru setelah ubah kredensial:", e);
    return false;
  }
}

function str(formData: FormData, k: string): string {
  const v = formData.get(k);
  return typeof v === "string" ? v : "";
}

// Batas percobaan verifikasi password (gabungan ganti password dan ganti email).
async function cekBatas(adminId: number): Promise<boolean> {
  const r = await consumeRateLimit(`akun:verif:${adminId}`, { limit: VERIF_LIMIT, windowSec: VERIF_WINDOW_SEC });
  return r.allowed;
}

export async function gantiPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = gantiPasswordSchema.safeParse({
    passwordLama: str(formData, "passwordLama"),
    passwordBaru: str(formData, "passwordBaru"),
    konfirmasi: str(formData, "konfirmasi"),
  });
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error) };

  if (!(await cekBatas(admin.id))) return { message: PESAN_TERLALU_BANYAK };

  const user = await prisma.user.findUnique({
    where: { id: admin.id },
    select: { passwordHash: true, email: true },
  });
  if (!user || !(await bcrypt.compare(parsed.data.passwordLama, user.passwordHash))) {
    return { fieldErrors: { passwordLama: [PESAN_PASSWORD_SALAH] } };
  }

  // Naikkan versi sesi: semua sesi lain tidak berlaku lagi.
  await prisma.user.update({
    where: { id: admin.id },
    data: {
      passwordHash: await bcrypt.hash(parsed.data.passwordBaru, 12),
      sessionVersion: { increment: 1 },
    },
  });
  await resetRateLimit(`akun:verif:${admin.id}`);

  if (!(await masukUlang(user.email, parsed.data.passwordBaru))) redirect(REDIRECT_MASUK_ULANG);
  revalidatePath("/admin/akun");
  return { ok: true, message: "Password diubah. Perangkat lain sudah keluar, perangkat ini tetap masuk." };
}

export async function gantiEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const emailRaw = str(formData, "email");
  const parsed = gantiEmailSchema.safeParse({ email: emailRaw, password: str(formData, "password") });
  if (!parsed.success) return { fieldErrors: zodFieldErrors(parsed.error), values: { email: emailRaw } };

  if (!(await cekBatas(admin.id))) return { message: PESAN_TERLALU_BANYAK, values: { email: emailRaw } };

  const user = await prisma.user.findUnique({
    where: { id: admin.id },
    select: { passwordHash: true, email: true },
  });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { fieldErrors: { password: [PESAN_PASSWORD_SALAH] }, values: { email: emailRaw } };
  }
  if (user.email === parsed.data.email) {
    return { fieldErrors: { email: ["Email baru sama dengan email saat ini."] }, values: { email: emailRaw } };
  }

  try {
    // Kredensial login berubah: naikkan versi sesi agar perangkat lain keluar.
    await prisma.user.update({
      where: { id: admin.id },
      data: { email: parsed.data.email, sessionVersion: { increment: 1 } },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { fieldErrors: { email: ["Email sudah dipakai."] }, values: { email: emailRaw } };
    }
    throw e;
  }
  await resetRateLimit(`akun:verif:${admin.id}`);

  if (!(await masukUlang(parsed.data.email, parsed.data.password))) redirect(REDIRECT_MASUK_ULANG);
  revalidatePath("/admin/akun");
  return { ok: true, message: "Email diubah. Perangkat lain sudah keluar, perangkat ini tetap masuk. Gunakan email baru saat masuk berikutnya.", values: { email: "" } };
}
