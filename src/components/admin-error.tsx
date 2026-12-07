"use client";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-4 text-red-900">
      <p className="font-medium">Terjadi kesalahan. Coba lagi.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 rounded-md bg-red-800 px-3 py-1 text-sm text-white hover:bg-red-700"
      >
        Coba lagi
      </button>
    </div>
  );
}
