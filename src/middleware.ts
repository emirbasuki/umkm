import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Hanya lapisan UX (redirect cepat). Keamanan sebenarnya: requireAdmin() di server.
export default NextAuth(authConfig).auth;

export const config = { matcher: ["/admin/:path*"] };
