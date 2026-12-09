import { z } from "zod";

// bcrypt hanya memakai 72 byte pertama; tolak yang lebih panjang.
const byteMaks72 = (p: string) => Buffer.byteLength(p, "utf8") <= 72;

export const gantiPasswordSchema = z
  .object({
    passwordLama: z.string().min(1, "Password saat ini wajib diisi").refine(byteMaks72, "Password terlalu panjang"),
    passwordBaru: z
      .string()
      .min(8, "Password baru minimal 8 karakter")
      .refine(byteMaks72, "Password baru maksimal 72 byte"),
    konfirmasi: z.string().min(1, "Ulangi password baru"),
  })
  .superRefine((d, ctx) => {
    if (d.konfirmasi !== d.passwordBaru) {
      ctx.addIssue({ code: "custom", path: ["konfirmasi"], message: "Konfirmasi tidak sama dengan password baru" });
    }
    if (d.passwordBaru === d.passwordLama) {
      ctx.addIssue({ code: "custom", path: ["passwordBaru"], message: "Password baru harus berbeda dari password saat ini" });
    }
  });

export const gantiEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email baru wajib diisi")
    .max(254, "Email terlalu panjang")
    .pipe(z.email("Format email tidak valid"))
    .transform((s) => s.toLowerCase()),
  password: z.string().min(1, "Password wajib diisi").refine(byteMaks72, "Password terlalu panjang"),
});
