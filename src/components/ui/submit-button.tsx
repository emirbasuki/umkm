"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  pendingText = "Memproses...",
  className = "",
  disabled = false,
  tema,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
  /** "toko" memakai token warna toko; tanpa ini tampilan admin netral. */
  tema?: "toko";
  /** Untuk form dengan beberapa tombol: teks proses hanya tampil di tombol yang ditekan. */
  name?: string;
  value?: string;
}) {
  const { pending, data } = useFormStatus();
  const aktif = pending && (!name || data?.get(name) === value);
  const gaya =
    tema === "toko"
      ? "min-h-[52px] rounded-[14px] bg-teks px-4 py-2 text-base font-semibold text-permukaan transition-colors hover:bg-teks-hover"
      : "min-h-11 rounded-md bg-gray-900 px-4 py-2 text-base font-medium text-white hover:bg-gray-700";
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      className={`${gaya} disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {aktif ? pendingText : children}
    </button>
  );
}
