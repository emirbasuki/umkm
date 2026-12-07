import { z } from "zod";

// id dari URL/form: string digit -> int positif.
export const idSchema = z
  .string()
  .regex(/^\d+$/, "ID tidak valid")
  .transform(Number)
  .pipe(z.number().int().min(1).max(2147483647));
