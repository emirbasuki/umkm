import { z } from "zod";

export type ActionState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

export function zodFieldErrors(err: z.ZodError): Record<string, string[] | undefined> {
  return z.flattenError(err).fieldErrors as Record<string, string[] | undefined>;
}

// Ambil nilai string dari FormData (abaikan File) untuk mengisi ulang form.
export function formValues(formData: FormData, names: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const n of names) {
    const v = formData.get(n);
    if (typeof v === "string") out[n] = v;
  }
  return out;
}
