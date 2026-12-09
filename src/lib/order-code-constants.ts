// Aman diimpor dari klien (tanpa node:crypto).
// 32 karakter (tanpa 0, 1, I, O) sehingga `byte & 31` tidak menimbulkan bias.
export const ORDER_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const ORDER_CODE_LENGTH = 8;
