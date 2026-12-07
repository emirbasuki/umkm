import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">Dashboard (segera)</h1>
      <p className="mt-2 text-gray-700">Ringkasan penjualan akan tersedia di fase berikutnya.</p>
    </div>
  );
}
