import type { NextAuthConfig } from "next-auth";

// Konfigurasi edge-safe: JANGAN impor prisma/bcrypt di sini (dipakai middleware).
export const authConfig = {
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const loggedIn = !!auth?.user;
      // Halaman login selalu boleh; redirect untuk admin yang sudah masuk dilakukan
      // di server (getAdmin) agar JWT basi tidak menyebabkan redirect loop.
      if (nextUrl.pathname === "/admin/login") return true;
      return loggedIn;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
