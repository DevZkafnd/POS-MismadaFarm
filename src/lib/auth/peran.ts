/**
 * Dua peran RBAC. Nilai harus sama persis dengan isi tabel `peran`
 * pada `mismada_farm_schema.sql`.
 *
 * Catatan: peran "penerus_usaha" DIHAPUS; seluruh haknya dialihkan ke Pemilik
 * (permintaan pemilik toko — cukup dua peran: Pemilik & Kasir).
 */
export const PERAN = {
  PEMILIK: "pemilik",
  KASIR: "kasir",
} as const;

export type NamaPeran = (typeof PERAN)[keyof typeof PERAN];

export const SEMUA_PERAN: NamaPeran[] = [PERAN.PEMILIK, PERAN.KASIR];

export const LABEL_PERAN: Record<NamaPeran, string> = {
  [PERAN.PEMILIK]: "Pemilik",
  [PERAN.KASIR]: "Kasir",
};

export function peranValid(nilai: string): nilai is NamaPeran {
  return (SEMUA_PERAN as string[]).includes(nilai);
}
