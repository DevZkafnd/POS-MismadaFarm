/**
 * Lini "Umum" menampung pengeluaran yang tidak bisa dipisah per lini (BR-10).
 * Khusus pengeluaran: tidak dipakai barang maupun penjualan, dan hanya tampil
 * di laporan konsolidasi.
 */
export const LINI_UMUM = "Umum";

export function adalahLiniUmum(namaLini: string): boolean {
  return namaLini.trim().toLowerCase() === LINI_UMUM.toLowerCase();
}
