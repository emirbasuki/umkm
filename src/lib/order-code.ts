import { randomBytes } from "node:crypto";

import { ORDER_CODE_ALPHABET, ORDER_CODE_LENGTH } from "./order-code-constants";

export { ORDER_CODE_ALPHABET, ORDER_CODE_LENGTH };

export function generateOrderCode(): string {
  const bytes = randomBytes(ORDER_CODE_LENGTH);
  let code = "";
  for (let i = 0; i < ORDER_CODE_LENGTH; i++) {
    code += ORDER_CODE_ALPHABET[bytes[i] & 31];
  }
  return code;
}
