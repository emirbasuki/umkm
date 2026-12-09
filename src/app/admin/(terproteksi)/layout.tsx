import { requireAdmin } from "@/lib/auth-guard";
import { namaTokoEfektif } from "@/lib/pengaturan/defaults";
import { getPengaturan } from "@/lib/pengaturan.server";
import { logoutAction } from "../login/actions";
import { AdminNav } from "./admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const namaToko = namaTokoEfektif(await getPengaturan());
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-gray-300 bg-gray-50 md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:block">
          <p className="font-semibold text-gray-900">{namaToko}</p>
          <p className="hidden text-sm text-gray-700 md:block">{admin.nama}</p>
          <form action={logoutAction} className="md:mt-3">
            <button
              type="submit"
              className="rounded-md border border-gray-400 px-3 py-1 text-sm text-gray-900 hover:bg-gray-100"
            >
              Keluar
            </button>
          </form>
        </div>
        <AdminNav />
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
