import type { ReactNode } from "react";

const controlClass =
  "mt-1 block w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-base text-gray-900 aria-[invalid=true]:border-red-600";

type Props = {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
  as?: "input" | "select";
  children?: ReactNode; // opsi untuk select
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "children">;

export function Field({ name, label, hint, error, prefix, as = "input", children, className, ...rest }: Props) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id: name,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  } as const;

  return (
    <div className={className}>
      <label htmlFor={name} className="block text-sm font-medium text-gray-900">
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
        ) : (
          <input {...common} {...rest} className={`${controlClass} ${prefix ? "rounded-l-none" : ""} ${rest.type === "file" ? "text-sm" : ""}`} />
        )}
      </div>
      {hint ? (
        <p id={hintId} className="mt-1 text-sm text-gray-700">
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
