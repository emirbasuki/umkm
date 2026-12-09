"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";
import { MAX_FOTO_BYTES } from "@/lib/storage/constants";
import { MAX_DESKRIPSI } from "@/lib/validation/produk";

type Initial = {
  nama: string;
  categoryId: string;
  deskripsi: string;
  harga: string;
  stok: string;
  aktif: boolean;
};

const initialState: ActionState = {};

export function ProdukForm({
  action,
  kategori,
  initial,
  fotoUrl,
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  kategori: { id: number; nama: string }[];
  initial: Initial;
  fotoUrl?: string | null;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  // React 19 mereset form setelah action; isi ulang dari state.values bila ada.
  const v = state.values;
  const [fotoError, setFotoError] = useState<string | null>(null);
  // Terkendali agar penghitung karakter tidak ikut ter-reset oleh React setelah action.
  const [deskripsi, setDeskripsi] = useState(v?.deskripsi ?? initial.deskripsi);
  const err = (n: string) => state.fieldErrors?.[n]?.[0];

  return (
    <form action={formAction} noValidate className="max-w-xl space-y-4">
      {state.message ? <Alert>{state.message}</Alert> : null}
      <Field name="nama" label="Nama produk" maxLength={100} required defaultValue={v?.nama ?? initial.nama} error={err("nama")} />
      <Field
        name="categoryId"
        label="Kategori"
        as="select"
        required
        defaultValue={v?.categoryId ?? initial.categoryId}
        error={err("categoryId")}
      >
        <option value="">Pilih kategori</option>
        {kategori.map((k) => (
          <option key={k.id} value={String(k.id)}>
            {k.nama}
          </option>
        ))}
      </Field>
      <Field
        name="deskripsi"
        label="Deskripsi (opsional)"
        as="textarea"
        rows={3}
        maxLength={MAX_DESKRIPSI}
        value={deskripsi}
        onChange={(e) => setDeskripsi(e.currentTarget.value)}
        hint={`${deskripsi.length} dari ${MAX_DESKRIPSI} karakter. Tampil di kartu produk.`}
        error={err("deskripsi")}
      />
      <Field
        name="harga"
        label="Harga"
        prefix="Rp"
        inputMode="numeric"
        autoComplete="off"
        required
        defaultValue={v?.harga ?? initial.harga}
        hint="Angka bulat tanpa titik atau koma."
        error={err("harga")}
      />
      <Field
        name="stok"
        label="Stok"
        inputMode="numeric"
        autoComplete="off"
        required
        defaultValue={v?.stok ?? initial.stok}
        error={err("stok")}
      />
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-900">
          <input
            type="checkbox"
            name="aktif"
            className="h-4 w-4"
            defaultChecked={v ? v.aktif === "on" : initial.aktif}
          />
          Aktif (tampil di katalog)
        </label>
      </div>
      <Field
        name="foto"
        label="Foto produk"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hint="JPG/PNG/WEBP, maks. 2 MB"
        error={fotoError ?? err("foto")}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          if (file && file.size > MAX_FOTO_BYTES) {
            setFotoError("Ukuran foto maksimal 2 MB.");
            e.currentTarget.value = "";
          } else {
            setFotoError(null);
          }
        }}
      />
      {fotoUrl ? (
        <label className="flex items-center gap-2 text-sm text-gray-900">
          <input type="checkbox" name="hapusFoto" className="h-4 w-4" />
          Hapus foto saat ini
        </label>
      ) : null}
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
