"use client";

import { useEffect, useRef, useState } from "react";

type Hasil = "" | "ok" | "gagal";

function SalinTombol({
  teks,
  label,
  ariaLabel,
  pesanOk,
}: {
  teks: string;
  label: string;
  ariaLabel: string;
  pesanOk: string;
}) {
  const [hasil, setHasil] = useState<Hasil>("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function salin() {
    let h: Hasil = "ok";
    try {
      await navigator.clipboard.writeText(teks);
    } catch {
      h = "gagal";
    }
    setHasil(h);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setHasil(""), 3000);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void salin()}
        aria-label={ariaLabel}
        className="min-h-11 shrink-0 rounded-xl border border-batas-input bg-permukaan px-3.5 text-sm font-semibold text-teks transition-colors hover:bg-latar"
      >
        {hasil === "ok" ? "Tersalin" : label}
      </button>
      <span role="status" className="sr-only">
        {hasil === "ok" ? pesanOk : ""}
      </span>
      {hasil === "gagal" ? (
        <span role="alert" className="basis-full text-sm text-red-700">
          Gagal menyalin. Salin secara manual.
        </span>
      ) : null}
    </>
  );
}

export function SalinKode({ kode }: { kode: string }) {
  return <SalinTombol teks={kode} label="Salin kode" ariaLabel="Salin kode pesanan" pesanOk="Kode disalin" />;
}

export function SalinRekening({ noRekening }: { noRekening: string }) {
  return (
    <SalinTombol teks={noRekening} label="Salin" ariaLabel="Salin nomor rekening" pesanOk="Nomor rekening disalin" />
  );
}
