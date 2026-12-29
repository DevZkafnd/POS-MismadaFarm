/**
 * Tanggal menurut jam toko (WIB), format YYYY-MM-DD.
 *
 * Wajib dipakai saat menyimpan kolom DATE. `CURRENT_DATE` di basis data memakai
 * UTC, sehingga catatan pukul 00.00-07.00 WIB jatuh ke hari sebelumnya dan
 * hilang dari rekap kas hari itu (BR-09).
 */
export function tanggalJakarta(d = new Date()): string {
  // en-CA menghasilkan format YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}
