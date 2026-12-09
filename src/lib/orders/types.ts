import type { ActionState } from "@/lib/action-state";

export type MasalahStok = {
  productId: number;
  nama: string;
  sisa: number;
  aktif: boolean;
};

export type CheckoutState = ActionState & {
  kode?: string;
  masalah?: MasalahStok[];
  hargaBerubah?: boolean;
};

export type InfoKeranjang = {
  id: number;
  nama: string;
  harga: number;
  fotoUrl: string | null;
  tersedia: boolean;
  maks: number;
  sisaTampil: number | null;
};
