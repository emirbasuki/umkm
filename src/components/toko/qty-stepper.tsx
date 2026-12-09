"use client";

const btn =
  "inline-flex h-11 w-11 items-center justify-center rounded-full border border-batas-input bg-permukaan text-xl text-teks transition-colors hover:bg-latar disabled:cursor-not-allowed disabled:opacity-50";

export function QtyStepper({
  nama,
  qty,
  maks,
  onChange,
}: {
  nama: string;
  qty: number;
  maks: number;
  onChange: (qty: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        className={btn}
        aria-label={`Kurangi jumlah ${nama}`}
        disabled={qty <= 1}
        onClick={() => onChange(qty - 1)}
      >
        <span aria-hidden>&minus;</span>
      </button>
      <output
        aria-live="polite"
        aria-label={`Jumlah ${nama}`}
        className="min-w-10 text-center text-base font-semibold tabular-nums text-teks"
      >
        {qty}
      </output>
      <button
        type="button"
        className={btn}
        aria-label={`Tambah jumlah ${nama}`}
        disabled={qty >= maks}
        onClick={() => onChange(qty + 1)}
      >
        <span aria-hidden>+</span>
      </button>
    </div>
  );
}
