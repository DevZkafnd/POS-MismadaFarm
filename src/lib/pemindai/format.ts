/**
 * Format barcode yang dibaca aplikasi (ISO/IEC 15420 untuk EAN/UPC, 18004 untuk
 * QR). Daftar sengaja pendek: makin sedikit format, makin cepat pembacaannya.
 */
export const FORMAT_BARCODE = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "qr_code"] as const;

export type FormatBarcode = (typeof FORMAT_BARCODE)[number];

/**
 * Irisan format yang diminta dengan yang didukung HP. Daftar kosong berarti
 * pendeteksi bawaan tidak bisa dipakai (mis. layanan Google Play belum siap) dan
 * pemanggil harus beralih ke pemindai cadangan.
 */
export function pilihFormat(tersedia: readonly string[]): FormatBarcode[] {
  return FORMAT_BARCODE.filter((f) => tersedia.includes(f));
}

/** EAN-13 adalah barcode kemasan warung; tanpa itu pendeteksi bawaan tak berguna. */
export function pendeteksiBawaanLayak(tersedia: readonly string[]): boolean {
  return pilihFormat(tersedia).includes("ean_13");
}
