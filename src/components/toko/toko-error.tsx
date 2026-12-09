"use client";

export default function TokoError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-[22px] border border-kartu bg-permukaan p-6 text-teks">
      <p className="font-judul text-2xl font-bold">Terjadi kesalahan</p>
      <p className="mt-2 text-teks-sekunder">Silakan coba lagi.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 min-h-11 rounded-full bg-teks px-5 font-semibold text-permukaan transition-colors hover:bg-teks-hover"
      >
        Coba lagi
      </button>
    </div>
  );
}
