"use client";

import { useState, useTransition } from "react";
import { deleteKategori } from "./actions";
import { Alert } from "@/components/ui/alert";

export function DeleteKategoriButton({ id, nama }: { id: number; nama: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    if (!confirm(`Hapus kategori "${nama}"?`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteKategori(id);
      if (!res.ok && res.message) setError(res.message);
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="rounded-md border border-red-400 px-3 py-1 text-sm text-red-800 hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? "Menghapus..." : "Hapus"}
      </button>
      {error ? (
        <div className="mt-2 max-w-xs">
          <Alert>{error}</Alert>
        </div>
      ) : null}
    </div>
  );
}
