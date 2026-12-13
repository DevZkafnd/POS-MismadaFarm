import { z } from "zod";

/**
 * Validasi muatan pembatalan transaksi (BR-13 / FR-17).
 * Alasan wajib diisi — pembatalan tidak boleh tanpa alasan.
 */

export const skemaPembatalan = z.object({
  alasan: z
    .string()
    .trim()
    .min(1, "Alasan pembatalan wajib diisi")
    .max(500, "Alasan terlalu panjang"),
});

export type MasukanPembatalan = z.infer<typeof skemaPembatalan>;

/** Pola UUID untuk memvalidasi id transaksi pada URL. */
export const polaUuidTransaksi =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
