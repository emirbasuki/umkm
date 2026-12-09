"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";
import { MAX_GAMBAR_PENGATURAN_BYTES } from "@/lib/storage/constants";
import type { JenisGambarPengaturan } from "@/lib/validation/pengaturan";
import { kelolaGambar } from "./actions";

const initialState: ActionState = {};
const MAKS_MB = MAX_GAMBAR_PENGATURAN_BYTES / 1_000_000;

// Satu jenis gambar = satu form (unggah dan hapus lewat field `aksi`), terpisah dari form info toko.
export function GambarForm({
  jenis,
  label,
  hint,
  url,
  previewClass,
  previewAlt,
}: {
  jenis: JenisGambarPengaturan;
  label: string;
  hint: string;
  url: string | null;
  previewClass: string;
  previewAlt: string;
}) {
  const [state, action] = useActionState(kelolaGambar, initialState);
  const [ukuranError, setUkuranError] = useState<string | null>(null);

  return (
    <div className="max-w-xl space-y-3">
      {state.message ? <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      {url ? (
        <div className={`overflow-hidden rounded-md border border-gray-300 bg-gray-50 ${previewClass}`}>
          <Image
            src={url}
            alt={previewAlt}
            width={600}
            height={600}
            unoptimized
            className="h-full w-full object-contain"
          />
        </div>
      ) : (
        <p className="text-sm text-gray-700">Belum ada {label.toLowerCase()}.</p>
      )}
      <form action={action} noValidate className="space-y-3">
        <input type="hidden" name="jenis" value={jenis} />
        <Field
          id={`gambar-${jenis}`}
          name="gambar"
          label={url ? `Ganti ${label.toLowerCase()}` : `Unggah ${label.toLowerCase()}`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hint={hint}
          error={ukuranError ?? state.fieldErrors?.gambar?.[0]}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file && file.size > MAX_GAMBAR_PENGATURAN_BYTES) {
              setUkuranError(`Ukuran gambar maksimal ${MAKS_MB} MB.`);
              e.currentTarget.value = "";
            } else {
              setUkuranError(null);
            }
          }}
        />
        {/* Tombol Unggah pertama: itulah yang dipakai saat Enter ditekan. */}
        <div className="flex flex-wrap gap-3">
          <SubmitButton name="aksi" value="unggah" pendingText="Mengunggah...">
            Unggah
          </SubmitButton>
          {url ? (
            <SubmitButton
              name="aksi"
              value="hapus"
              pendingText="Menghapus..."
              className="bg-white! text-red-800! border border-red-400 hover:bg-red-50!"
            >
              Hapus {label.toLowerCase()}
            </SubmitButton>
          ) : null}
        </div>
      </form>
    </div>
  );
}
