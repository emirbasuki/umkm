"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { deleteProduk, setAktifProduk } from "./actions";
import { Alert } from "@/components/ui/alert";

export function ProdukActions({
  id,
  nama,
  aktif,
}: {
  id: number;
  nama: string;
  aktif: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok && res.message) setError(res.message);
    });
  }

  const btn = "rounded-md border px-3 py-1 text-sm disabled:opacity-60";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/produk/${id}/edit`} className={`${btn} border-gray-400 text-gray-900 hover:bg-gray-100`}>
          Edit
        </Link>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => setAktifProduk(id, !aktif))}
          className={`${btn} border-gray-400 text-gray-900 hover:bg-gray-100`}
        >
          {aktif ? "Nonaktifkan" : "Aktifkan"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm(`Hapus produk "${nama}"?`)) run(() => deleteProduk(id));
          }}
          className={`${btn} border-red-400 text-red-800 hover:bg-red-50`}
        >
          Hapus
        </button>
      </div>
      {error ? (
        <div className="mt-2 max-w-xs">
          <Alert>{error}</Alert>
        </div>
      ) : null}
    </div>
  );
}
