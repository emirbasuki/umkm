import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { GantiEmailForm, GantiPasswordForm } from "./akun-forms";

export const metadata: Metadata = { title: "Akun" };

export default async function AkunPage() {
  const admin = await requireAdmin();
  const user = await prisma.user.findUnique({ where: { id: admin.id }, select: { email: true } });

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-semibold text-gray-900">Akun</h1>

      <section aria-labelledby="sec-password">
        <h2 id="sec-password" className="mb-1 text-lg font-medium text-gray-900">
          Ganti password
        </h2>
        <p className="mb-3 max-w-md text-sm text-gray-700">
          Setelah password diganti, perangkat ini tetap masuk dan perangkat lain akan keluar.
        </p>
        <GantiPasswordForm />
      </section>

      <section aria-labelledby="sec-email">
        <h2 id="sec-email" className="mb-3 text-lg font-medium text-gray-900">
          Ganti email
        </h2>
        <GantiEmailForm emailSaatIni={user?.email ?? ""} />
      </section>
    </div>
  );
}
