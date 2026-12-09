"use client";

import { useEffect, useId, useRef } from "react";

// Dialog konfirmasi berbasis <dialog> modal: fokus masuk ke dialog, Escape menutup,
// fokus dikembalikan ke `returnFocusRef` saat ditutup.
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  returnFocusRef,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      cancelRef.current?.focus();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClose={() => {
        // Ditutup tanpa lewat prop (mis. oleh browser): sinkronkan state induk.
        if (open) onCancel();
        returnFocusRef.current?.focus();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-gray-400 bg-white p-5 text-gray-900 backdrop:bg-black/50"
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      <p id={descId} className="mt-2 text-gray-700">
        {description}
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-md border border-gray-400 px-4 text-gray-900 hover:bg-gray-100"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-11 rounded-md bg-red-700 px-4 font-medium text-white hover:bg-red-800"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
