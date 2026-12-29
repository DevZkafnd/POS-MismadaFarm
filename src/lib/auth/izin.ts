/**
 * Peta izin TERPUSAT per peran.
 *
 * Satu sumber kebenaran hak akses untuk DUA lapisan:
 * - lapisan server: `requireIzin()` (src/lib/auth/rbac.ts) menolak permintaan 403.
 * - lapisan UI: `navigasi.ts` menyembunyikan menu, dan halaman menyembunyikan
 *   tombol aksi bila peran hanya berhak "lihat".
 *
 * Dua tingkat per sumber daya:
 * - "lihat" = boleh membuka & membaca, tidak boleh mengubah.
 * - "ubah"  = boleh mengubah (sekaligus boleh melihat).
 * - null    = tidak boleh membuka sama sekali.
 *
 * Catatan: peran "penerus_usaha" DIHAPUS; seluruh haknya dialihkan ke Pemilik
 * (permintaan pemilik toko — cukup dua peran: Pemilik & Kasir).
 *
 * Pembagian tugas agar Kasir jelas berbeda dari Pemilik:
 * - Kasir  = petugas harian: jual, kasbon, retur pelanggan, penerimaan barang,
 *   titip jual, pengeluaran, cek stok, rekap kas (matriks laporan, T-5).
 * - Pemilik = pengelola & pengawas: harga & master barang, hitung stok, hutang,
 *   laporan, kelola pengguna; untuk penjualan hanya MELIHAT (tidak menjual).
 */
import { PERAN, type NamaPeran } from "./peran";

export const AKSES = {
  LIHAT: "lihat",
  UBAH: "ubah",
} as const;

export type TingkatAkses = (typeof AKSES)[keyof typeof AKSES];

/** Daftar sumber daya yang diatur hak aksesnya. */
export const SUMBER_DAYA = {
  DASBOR: "dasbor",
  PENJUALAN: "penjualan",
  RETUR_PELANGGAN: "retur_pelanggan",
  RETUR_PEMASOK: "retur_pemasok",
  KASBON: "kasbon",
  PENERIMAAN: "penerimaan",
  TITIP_JUAL: "titip_jual",
  CEK_STOK: "cek_stok",
  MASTER_BARANG: "master_barang",
  HARGA_BARANG: "harga_barang",
  OPNAME: "opname",
  OPNAME_SETUJUI: "opname_setujui",
  HUTANG_PEMASOK: "hutang_pemasok",
  PENGELUARAN: "pengeluaran",
  REKAP_HARIAN: "rekap_harian",
  PEMBATALAN: "pembatalan",
  LAPORAN: "laporan",
  EKSPOR: "ekspor",
  KELOLA_PENGGUNA: "kelola_pengguna",
  RIWAYAT_AKTIVITAS: "riwayat_aktivitas",
  NOTIFIKASI: "notifikasi",
  DAFTAR_BELANJA: "daftar_belanja",
} as const;

export type SumberDaya = (typeof SUMBER_DAYA)[keyof typeof SUMBER_DAYA];

const { LIHAT, UBAH } = AKSES;

/**
 * Matriks hak akses tiap sumber daya (dua peran: Pemilik & Kasir).
 * V → "ubah", L → "lihat", – → null.
 */
export const PETA_IZIN: Record<SumberDaya, Record<NamaPeran, TingkatAkses | null>> = {
  // Dasbor: semua peran penuh.
  [SUMBER_DAYA.DASBOR]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Penjualan: HANYA Kasir yang menjual. Pemilik hanya melihat (pengawasan).
  [SUMBER_DAYA.PENJUALAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
  },
  [SUMBER_DAYA.RETUR_PELANGGAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Retur ke pemasok bukan tugas kasir.
  [SUMBER_DAYA.RETUR_PEMASOK]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  [SUMBER_DAYA.KASBON]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Penerimaan & titip jual: kasir yang menerima barang di warung juga mencatat.
  [SUMBER_DAYA.PENERIMAAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  [SUMBER_DAYA.TITIP_JUAL]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Cek stok & barang: semua peran penuh.
  [SUMBER_DAYA.CEK_STOK]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Master barang (nama, barcode, satuan, stok minimum) & harga: hanya Pemilik.
  [SUMBER_DAYA.MASTER_BARANG]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  [SUMBER_DAYA.HARGA_BARANG]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Stok opname & persetujuannya (BR-08): kini Pemilik.
  [SUMBER_DAYA.OPNAME]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  [SUMBER_DAYA.OPNAME_SETUJUI]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Hutang pemasok: Pemilik penuh; Kasir –.
  [SUMBER_DAYA.HUTANG_PEMASOK]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Pengeluaran & rekap harian (tutup toko): Pemilik & Kasir.
  [SUMBER_DAYA.PENGELUARAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  [SUMBER_DAYA.REKAP_HARIAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
  },
  // Pembatalan transaksi (BR-13): kini Pemilik.
  [SUMBER_DAYA.PEMBATALAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Laporan & ekspor: hanya Pemilik (kasir tidak melihat laba-rugi).
  [SUMBER_DAYA.LAPORAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  [SUMBER_DAYA.EKSPOR]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Kelola pengguna & hak akses: hanya Pemilik.
  [SUMBER_DAYA.KELOLA_PENGGUNA]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Riwayat aktivitas: hanya Pemilik.
  [SUMBER_DAYA.RIWAYAT_AKTIVITAS]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
  // Notifikasi: semua peran, hanya melihat.
  [SUMBER_DAYA.NOTIFIKASI]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: LIHAT,
  },
  // Daftar belanja (pengadaan): tugas Pemilik. Kasir tidak berhak.
  [SUMBER_DAYA.DAFTAR_BELANJA]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
  },
};

/** Tingkat akses peran terhadap sumber daya, atau null bila tidak berhak. */
export function akses(peran: NamaPeran, sumber: SumberDaya): TingkatAkses | null {
  return PETA_IZIN[sumber]?.[peran] ?? null;
}

/** Boleh membuka/membaca (baik "lihat" maupun "ubah"). */
export function bolehLihat(peran: NamaPeran, sumber: SumberDaya): boolean {
  return akses(peran, sumber) !== null;
}

/** Boleh mengubah (hanya tingkat "ubah"). */
export function bolehUbah(peran: NamaPeran, sumber: SumberDaya): boolean {
  return akses(peran, sumber) === UBAH;
}

/** Daftar peran yang minimal punya tingkat akses tertentu (untuk pesan/laporan). */
export function peranYangBoleh(sumber: SumberDaya, minimal: TingkatAkses = LIHAT): NamaPeran[] {
  const daftar = Object.values(PERAN) as NamaPeran[];
  return daftar.filter((peran) => {
    const a = akses(peran, sumber);
    if (a === null) return false;
    return minimal === LIHAT ? true : a === UBAH;
  });
}
