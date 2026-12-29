/**
 * Indeks barcode di memori, supaya hasil pindai langsung cocok tanpa menunggu
 * jaringan. Kode tak dikenal tetap hanya dilaporkan, tidak membuat barang (U-03).
 */
export type IndeksBarcode<T> = Map<string, T>;

export function buatIndeks<T extends { kodeBarcode: string | null }>(
  daftar: T[],
): IndeksBarcode<T> {
  const indeks: IndeksBarcode<T> = new Map();
  for (const b of daftar) {
    const kode = b.kodeBarcode?.trim();
    if (kode) indeks.set(kode, b);
  }
  return indeks;
}

/**
 * UPC-A (12 angka) dan EAN-13 berawalan nol adalah nomor barang yang sama;
 * tiap HP melaporkannya dengan bentuk berbeda.
 */
function bentukLain(kode: string): string | null {
  if (/^\d{12}$/.test(kode)) return `0${kode}`;
  if (/^0\d{12}$/.test(kode)) return kode.slice(1);
  return null;
}

/** Cocokkan persis dulu (nol di depan dipertahankan), baru bentuk UPC-A/EAN-13. */
export function cariDiIndeks<T>(indeks: IndeksBarcode<T>, kodeMentah: string): T | null {
  const kode = kodeMentah.trim();
  if (kode === "") return null;
  const lain = bentukLain(kode);
  return indeks.get(kode) ?? (lain ? indeks.get(lain) : undefined) ?? null;
}
