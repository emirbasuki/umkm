"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";
import { PRESET_AKSEN, WARNA_TETAP, getPresetAksen } from "@/lib/pengaturan/tema";
import { simpanTema } from "./actions";

const initialState: ActionState = {};

export function TemaForm({ initialKey }: { initialKey: string }) {
  const [state, formAction] = useActionState(simpanTema, initialState);
  const [pilihan, setPilihan] = useState(getPresetAksen(initialKey).key as string);
  const p = getPresetAksen(pilihan);
  const error = state.fieldErrors?.warnaAksen?.[0];

  return (
    <form action={formAction} noValidate className="max-w-xl space-y-4">
      {state.message ? <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      <fieldset aria-describedby={error ? "warnaAksen-error" : undefined}>
        <legend className="mb-2 text-sm font-medium text-gray-900">Warna aksen</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESET_AKSEN.map((preset) => (
            <label key={preset.key} className="relative block cursor-pointer">
              <input
                type="radio"
                name="warnaAksen"
                value={preset.key}
                checked={pilihan === preset.key}
                onChange={() => setPilihan(preset.key)}
                className="peer sr-only"
              />
              <span className="flex min-h-11 items-center gap-2 rounded-md border border-gray-400 bg-white px-3 py-2 text-sm text-gray-900 peer-checked:border-2 peer-checked:border-gray-900 peer-checked:font-semibold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-700">
                <span
                  aria-hidden
                  className="h-6 w-6 shrink-0 rounded-full border border-black/20"
                  style={{ backgroundColor: preset.aksen }}
                />
                {preset.label}
                {pilihan === preset.key ? <span className="sr-only"> (dipilih)</span> : null}
              </span>
            </label>
          ))}
        </div>
        {error ? (
          <p id="warnaAksen-error" role="alert" className="mt-1 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </fieldset>

      <div
        className="rounded-md border p-4"
        style={{ backgroundColor: WARNA_TETAP.latar, borderColor: WARNA_TETAP.borderKartu }}
      >
        <p className="mb-2 text-sm" style={{ color: WARNA_TETAP.teksSekunder }}>
          Contoh tampilan di toko ({p.label})
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="inline-flex min-h-11 items-center rounded-full px-5 text-sm font-medium"
            style={{ backgroundColor: p.aksen, color: "#FFFFFF" }}
          >
            Lihat keranjang
          </span>
          <span
            className="inline-flex items-center rounded-full px-3 py-1 text-sm font-medium"
            style={{ backgroundColor: p.pilLatar, color: p.pilTeks }}
          >
            Sedang disiapkan
          </span>
          <span className="text-sm font-medium" style={{ color: p.teksAksen }}>
            Tinggal 3
          </span>
        </div>
      </div>

      <SubmitButton>Simpan warna</SubmitButton>
    </form>
  );
}
