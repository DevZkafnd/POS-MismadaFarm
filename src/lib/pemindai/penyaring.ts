/** Jeda anti-dobel untuk barcode yang sama (ms). */
export const JEDA_KODE_SAMA_MS = 1200;

/**
 * Menyaring hasil baca kamera pada mode pindai beruntun.
 *
 * - Jeda dihitung sejak barcode TERAKHIR TERLIHAT, bukan sejak diterima. Barang
 *   yang lama dipegang di depan kamera tetap dihitung satu; supaya jumlahnya
 *   bertambah, barang dijauhkan dulu lalu dipindai lagi.
 * - Kode yang belum dikenal harus terbaca dua kali berturut-turut, karena salah
 *   baca sesekali (terutama UPC-E) nyaris selalu menghasilkan kode tak dikenal.
 */
export class PenyaringPindai {
  private terlihat = new Map<string, number>();
  private kandidat: string | null = null;

  constructor(private readonly jeda = JEDA_KODE_SAMA_MS) {}

  terima(kode: string, kini: number, dikenal = true): boolean {
    for (const [k, waktu] of this.terlihat) {
      if (kini - waktu >= this.jeda) this.terlihat.delete(k);
    }

    if (this.terlihat.has(kode)) {
      this.terlihat.set(kode, kini);
      return false;
    }
    if (!dikenal && this.kandidat !== kode) {
      this.kandidat = kode;
      return false;
    }

    this.kandidat = null;
    this.terlihat.set(kode, kini);
    return true;
  }
}
