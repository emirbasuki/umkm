import { z } from "zod";
import { ORDER_CODE_ALPHABET, ORDER_CODE_LENGTH } from "@/lib/order-code-constants";

export const kodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(new RegExp(`^[${ORDER_CODE_ALPHABET}]{${ORDER_CODE_LENGTH}}$`), "Kode pesanan tidak valid");
