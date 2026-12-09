"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { checkoutAction } from "./actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import { useCart } from "@/lib/cart/cart-context";
import type { CheckoutState, MasalahStok } from "@/lib/orders/types";

const initialState: CheckoutState = {};

export function CheckoutForm({
  items,
  totalDilihat,
  diblokir,
  onMasalah,
  onHargaBerubah,
  onTerkirim,
}: {
  items: { productId: number; qty: number }[];
  totalDilihat: number;
  diblokir: boolean;
  onMasalah: (masalah: MasalahStok[]) => void;
  onHargaBerubah: () => void;
  onTerkirim: () => void;
}) {
  const [state, formAction] = useActionState(checkoutAction, initialState);
  const router = useRouter();
  const { clear } = useCart();
  const alertRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const v = state.values;
  const err = (n: string) => state.fieldErrors?.[n]?.[0];

  useEffect(() => {
    if (state.ok && state.kode) {
      onTerkirim(); // tahan tampilan "terkirim" agar keranjang kosong tidak berkedip
      clear();
      router.replace(`/pesanan/${state.kode}`);
      return;
    }
    if (state.masalah) onMasalah(state.masalah);
    if (state.hargaBerubah) onHargaBerubah();
    if (state.message) {
      alertRef.current?.focus();
    } else if (state.fieldErrors) {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [state, clear, router, onMasalah, onHargaBerubah, onTerkirim]);

  const catatanError = err("catatan");

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="space-y-4 rounded-[20px] border border-kartu bg-permukaan p-4"
    >
      <h2 className="text-[17px] font-bold text-teks">Data pemesan</h2>
      {state.message ? (
        <div ref={alertRef} tabIndex={-1}>
          <Alert>{state.message}</Alert>
        </div>
      ) : null}
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <input type="hidden" name="totalDilihat" value={String(totalDilihat)} />
      <Field
        tema="toko"
        name="nama"
        label="Nama"
        autoComplete="name"
        maxLength={60}
        required
        defaultValue={v?.nama ?? ""}
        error={err("nama")}
      />
      <Field
        tema="toko"
        name="noHp"
        label="Nomor HP (WhatsApp)"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        required
        defaultValue={v?.noHp ?? ""}
        hint="Contoh: 0812 3456 7890"
        error={err("noHp")}
      />
      <div>
        <label htmlFor="catatan" className="block text-sm font-semibold text-teks">
          Catatan (opsional)
        </label>
        <textarea
          id="catatan"
          name="catatan"
          rows={3}
          maxLength={300}
          placeholder="Mis. diambil jam 5 sore"
          defaultValue={v?.catatan ?? ""}
          aria-invalid={catatanError ? true : undefined}
          aria-describedby={catatanError ? "catatan-error" : undefined}
          className="mt-1 block w-full rounded-xl border border-batas-input bg-permukaan px-3 py-2 text-base text-teks placeholder:text-teks-sekunder aria-[invalid=true]:border-red-700"
        />
        {catatanError ? (
          <p id="catatan-error" role="alert" className="mt-1 text-sm text-red-700">
            {catatanError}
          </p>
        ) : null}
      </div>
      <SubmitButton tema="toko" pendingText="Mengirim..." disabled={diblokir} className="w-full">
        Kirim pesanan
      </SubmitButton>
    </form>
  );
}
