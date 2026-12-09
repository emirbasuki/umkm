import type { ReactNode } from "react";

const controlNetral =
  "mt-1 block min-h-11 w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-base text-gray-900 aria-[invalid=true]:border-red-600";

type Props = {
  name: string;
  /** Opsional; default = name. Wajib dibedakan bila nama yang sama dipakai di beberapa form satu halaman. */
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
  as?: "input" | "select" | "textarea";
  rows?: number; // khusus textarea
  children?: ReactNode; // opsi untuk select
  // Dipakai bersama oleh input dan textarea.
  onChange?: React.ChangeEventHandler<HTMLInputElement & HTMLTextAreaElement>;
  /** "toko" memakai token warna toko; tanpa ini tampilan admin netral. */
  tema?: "toko";
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "children" | "onChange">;

const controlToko =
  "mt-1 block min-h-11 w-full rounded-xl border border-batas-input bg-permukaan px-3 py-2 text-base text-teks aria-[invalid=true]:border-red-700";

export function Field({ name, id: idProp, label, hint, error, prefix, as = "input", rows = 3, children, className, onChange, tema, ...rest }: Props) {
  const toko = tema === "toko";
  const controlClass = toko ? controlToko : controlNetral;
  const id = idProp ?? name;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  } as const;

  return (
    <div className={className}>
      <label htmlFor={id} className={`block text-sm ${toko ? "font-semibold text-teks" : "font-medium text-gray-900"}`}>
        {label}
      </label>
      <div className="flex items-stretch">
        {prefix ? (
          <span className="mt-1 inline-flex items-center rounded-l-md border border-r-0 border-gray-400 bg-gray-100 px-3 text-sm text-gray-700">
            {prefix}
          </span>
        ) : null}
        {as === "select" ? (
          <select
            {...common}
            defaultValue={rest.defaultValue as string | undefined}
            required={rest.required}
            className={controlClass}
          >
            {children}
          </select>
        ) : as === "textarea" ? (
          <textarea
            {...common}
            rows={rows}
            {...(rest.value !== undefined
              ? { value: String(rest.value) }
              : { defaultValue: rest.defaultValue as string | undefined })}
            required={rest.required}
            maxLength={rest.maxLength}
            placeholder={rest.placeholder}
            onChange={onChange}
            className={`${controlClass} resize-y`}
          />
        ) : (
          <input {...common} {...rest} onChange={onChange} className={`${controlClass} ${prefix ? "rounded-l-none" : ""} ${rest.type === "file" ? "text-sm" : ""}`} />
        )}
      </div>
      {hint ? (
        <p id={hintId} className={`mt-1 text-sm ${toko ? "text-teks-sekunder" : "text-gray-700"}`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
