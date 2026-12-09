"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { kodeSchema } from "@/lib/validation/order-code";

export function CekPesananForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = new FormData(e.currentTarget).get("kode");
    const parsed = kodeSchema.safeParse(typeof raw === "string" ? raw : "");
    if (!parsed.success) {
      setError("Kode pesanan terdiri dari 8 huruf/angka. Periksa kembali.");
      return;
    }
    setError("");
    router.push(`/pesanan/${parsed.data}`);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full md:w-auto">
      <label htmlFor="cek-kode" className="block text-sm font-semibold text-teks">
        Cek pesanan
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id="cek-kode"
          name="kode"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          placeholder="Kode pesanan"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "cek-kode-error" : undefined}
          className="h-11 w-full min-w-0 rounded-xl border border-batas-input bg-permukaan px-3 text-base uppercase text-teks placeholder:normal-case placeholder:text-teks-sekunder aria-[invalid=true]:border-red-700 md:w-52"
        />
        <button
          type="submit"
          className="h-11 shrink-0 rounded-xl bg-teks px-[18px] text-base font-semibold text-permukaan transition-colors hover:bg-teks-hover"
        >
          Cek status
        </button>
      </div>
      {error ? (
        <p id="cek-kode-error" role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </form>
  );
}
