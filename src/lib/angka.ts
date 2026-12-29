const format = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

/**
 * Tampilan jumlah barang di semua layar: "15", "1,5", "1.500".
 * Kolom NUMERIC dibaca sebagai teks ("15.000"); tanpa ini terbaca lima belas ribu.
 */
export function formatJumlah(nilai: number | string): string {
  return format.format(Number(nilai));
}
