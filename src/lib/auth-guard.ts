import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export type Admin = { id: number; nama: string };

// Sesi valid + user masih ada di DB. Tanpa redirect (aman dipakai di halaman login).
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const session = await auth();
  const rawId = session?.user?.id;
  if (!rawId || !/^\d+$/.test(rawId)) return null;
  const user = await prisma.user.findUnique({
    where: { id: Number(rawId) },
    select: { id: true, nama: true, sessionVersion: true },
  });
  // Sesi dengan versi lama (mis. setelah password diganti di perangkat lain) tidak valid.
  if (!user || user.sessionVersion !== (session.sv ?? 0)) return null;
  return { id: user.id, nama: user.nama };
});

// Lapisan keamanan utama: panggil di baris pertama setiap server action,
// page, dan layout admin. Middleware hanya lapisan UX.
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
