"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { type ActionState, zodFieldErrors } from "@/lib/action-state";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi")
    .max(254, "Email terlalu panjang")
    .pipe(z.email("Format email tidak valid")),
  password: z
    .string()
    .min(1, "Password wajib diisi")
    .refine((p) => Buffer.byteLength(p, "utf8") <= 72, "Password terlalu panjang"), // batas bcrypt: 72 byte
});

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const rawEmail = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { fieldErrors: zodFieldErrors(parsed.error), values: { email: rawEmail } };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/admin",
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      const message =
        error.code === "rate_limited"
          ? "Terlalu banyak percobaan masuk. Coba lagi beberapa saat lagi."
          : "Email atau password salah.";
      return { message, values: { email: parsed.data.email } };
    }
    if (error instanceof AuthError) {
      console.error("Login gagal:", error);
      return {
        message: "Layanan sedang bermasalah. Coba lagi sebentar lagi.",
        values: { email: parsed.data.email },
      };
    }
    throw error; // termasuk NEXT_REDIRECT
  }
  return { ok: true };
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/admin/login" });
}
