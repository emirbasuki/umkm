import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/client-ip";
import { consumeRateLimit, resetRateLimit } from "@/lib/rate-limit";

export class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

const LOGIN_WINDOW_SEC = 15 * 60;
const LOGIN_IP_LIMIT = 10;
const LOGIN_EMAIL_LIMIT = 5;

// Hash bcrypt cost 12 dari string acak (bukan secret); dipakai agar bcrypt.compare
// tetap berjalan untuk email tak terdaftar (mencegah timing leak). Literal tetap
// agar tidak ada hashing 12-round tambahan pada request pertama.
const DUMMY_HASH = "$2b$12$QZ2hqTNcVJ.sD8oRcsyV2u0QILhWJf/Re2TzkeaflYqF.eRLAiigC";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).min(1),
  password: z.string().min(1).refine((p) => Buffer.byteLength(p, "utf8") <= 72), // batas bcrypt: 72 byte
});

// Callback jwt hanya menyalin sub/sv saat login (authConfig). Sengaja tidak ada jalur
// "update": klien pemegang cookie bisa memicunya lewat POST /api/auth/session.
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        let ip = getClientIp(request.headers);
        if (ip === "unknown") {
          try {
            ip = getClientIp(await headers());
          } catch {
            // di luar konteks request; tetap "unknown"
          }
        }

        const [byIp, byEmail] = await Promise.all([
          consumeRateLimit(`login:ip:${ip}`, { limit: LOGIN_IP_LIMIT, windowSec: LOGIN_WINDOW_SEC }),
          consumeRateLimit(`login:email:${email}`, { limit: LOGIN_EMAIL_LIMIT, windowSec: LOGIN_WINDOW_SEC }),
        ]);
        if (!byIp.allowed || !byEmail.allowed) throw new RateLimitedError();

        const user = await prisma.user.findUnique({ where: { email } });
        const ok = await bcrypt.compare(password, user?.passwordHash ?? (DUMMY_HASH));
        if (!user || !ok) return null;

        await resetRateLimit(`login:email:${email}`);
        return { id: String(user.id), name: user.nama, email: user.email, sv: user.sessionVersion };
      },
    }),
  ],
});
