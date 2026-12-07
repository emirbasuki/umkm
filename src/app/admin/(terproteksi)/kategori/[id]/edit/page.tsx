import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { idSchema } from "@/lib/validation/common";
import { KategoriForm } from "../../kategori-form";
import { updateKategori } from "../../actions";

export const metadata: Metadata = { title: "Edit Kategori" };

export default async function EditKategoriPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const parsed = idSchema.safeParse((await params).id);
  if (!parsed.success) notFound();
  const kategori = await prisma.category.findUnique({ where: { id: parsed.data } });
  if (!kategori) notFound();

  return (
    <div className="max-w-md space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900">Edit kategori</h1>
      <KategoriForm
        action={updateKategori.bind(null, kategori.id)}
        defaultNama={kategori.nama}
        submitLabel="Simpan"
      />
    </div>
  );
}
