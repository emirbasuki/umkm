"use client";

import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";
import {
  MAX_ALAMAT,
  MAX_ATAS_NAMA,
  MAX_BANK_NAMA,
  MAX_JAM,
  MAX_NAMA_TOKO,
  MAX_TEKS_SETELAH_PESAN,
} from "@/lib/validation/pengaturan";
import { simpanInfoToko } from "./actions";

export type InfoTokoInitial = {
  namaToko: string;
  alamatAmbil: string;
  jamAmbil: string;
  whatsapp: string;
  bankNama: string;
  bankNoRekening: string;
  bankAtasNama: string;
  teksSetelahPesan: string;
};

const initialState: ActionState = {};

export function InfoTokoForm({ initial }: { initial: InfoTokoInitial }) {
  const [state, formAction] = useActionState(simpanInfoToko, initialState);
  const v = state.values;
  const err = (n: string) => state.fieldErrors?.[n]?.[0];
  const val = (n: keyof InfoTokoInitial) => v?.[n] ?? initial[n];
  // Terkendali agar penghitung karakter tidak ikut ter-reset oleh React setelah action.
  const [teks, setTeks] = useState(val("teksSetelahPesan"));

  return (
    <form action={formAction} noValidate className="max-w-xl space-y-4">
      {state.message ? (
        <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : state.fieldErrors ? (
        <Alert>Ada isian yang perlu diperbaiki. Periksa kolom yang ditandai di bawah.</Alert>
      ) : null}

      <fieldset className="space-y-4">
        <legend className="mb-1 text-base font-medium text-gray-900">Informasi toko</legend>
        <Field
          name="namaToko"
          label="Nama toko"
          maxLength={MAX_NAMA_TOKO}
          required
          autoComplete="organization"
          defaultValue={val("namaToko")}
          error={err("namaToko")}
        />
        <Field
          name="alamatAmbil"
          label="Alamat pengambilan (opsional)"
          maxLength={MAX_ALAMAT}
          autoComplete="off"
          defaultValue={val("alamatAmbil")}
          hint="Toko hanya melayani ambil sendiri."
          error={err("alamatAmbil")}
        />
        <Field
          name="jamAmbil"
          label="Jam ambil (opsional)"
          maxLength={MAX_JAM}
          autoComplete="off"
          defaultValue={val("jamAmbil")}
          hint="Contoh: Setiap hari 08.00 sampai 17.00 WIB."
          error={err("jamAmbil")}
        />
        <Field
          name="whatsapp"
          label="Nomor WhatsApp (opsional)"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          defaultValue={val("whatsapp")}
          hint="Contoh: 081234567890. Disimpan sebagai 6281234567890."
          error={err("whatsapp")}
        />
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-base font-medium text-gray-900">Rekening bank (opsional)</legend>
        <p className="text-sm text-gray-700">
          Hanya tampil di halaman status pesanan yang masih baru atau diproses. Isi ketiga kolom atau
          kosongkan semuanya.
        </p>
        <Field
          name="bankNama"
          label="Nama bank"
          maxLength={MAX_BANK_NAMA}
          autoComplete="off"
          defaultValue={val("bankNama")}
          error={err("bankNama")}
        />
        <Field
          name="bankNoRekening"
          label="Nomor rekening"
          inputMode="numeric"
          autoComplete="off"
          defaultValue={val("bankNoRekening")}
          hint="Angka saja, 6 sampai 20 digit."
          error={err("bankNoRekening")}
        />
        <Field
          name="bankAtasNama"
          label="Atas nama"
          maxLength={MAX_ATAS_NAMA}
          autoComplete="off"
          defaultValue={val("bankAtasNama")}
          error={err("bankAtasNama")}
        />
      </fieldset>

      <Field
        name="teksSetelahPesan"
        label="Teks setelah pesanan dibuat (opsional)"
        as="textarea"
        rows={4}
        maxLength={MAX_TEKS_SETELAH_PESAN}
        value={teks}
        onChange={(e) => setTeks(e.currentTarget.value)}
        hint={`${teks.length} dari ${MAX_TEKS_SETELAH_PESAN} karakter. Tampil di halaman status pesanan. Kosong: memakai teks bawaan.`}
        error={err("teksSetelahPesan")}
      />

      <SubmitButton>Simpan pengaturan</SubmitButton>
    </form>
  );
}
