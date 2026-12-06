import { randomBytes } from "node:crypto";

// 32 karakter (tanpa 0, 1, I, O) sehingga `byte & 31` tidak menimbulkan bias.
export const ORDER_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const ORDER_CODE_LENGTH = 8;

export function generateOrderCode(): string {
  const bytes = randomBytes(ORDER_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < ORDER_CODE_LENGTH; i++) {
    code += ORDER_CODE_ALPHABET[bytes[i] & 31];
  }
  return code;
}
