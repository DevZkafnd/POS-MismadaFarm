/**
 * Peta izin TERPUSAT per peran (Tabel 4.10 proposal).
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
 * Matriks hak akses tiap sumber daya (baris Tabel 4.10 + fitur pendukung).
 * V → "ubah", L → "lihat", – → null.
 */
export const PETA_IZIN: Record<SumberDaya, Record<NamaPeran, TingkatAkses | null>> = {
  // Semua peran boleh memakai penuh.
  [SUMBER_DAYA.DASBOR]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Penjualan, retur pelanggan, dan pelunasan kasbon: Pemilik L, Kasir V, Penerus V.
  [SUMBER_DAYA.PENJUALAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  [SUMBER_DAYA.RETUR_PELANGGAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Retur ke pemasok bukan tugas kasir (spesifikasi langkah 2).
  [SUMBER_DAYA.RETUR_PEMASOK]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  [SUMBER_DAYA.KASBON]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Penerimaan barang: Pemilik L, Kasir V, Penerus V.
  [SUMBER_DAYA.PENERIMAAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  [SUMBER_DAYA.TITIP_JUAL]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Cek stok dan harga: semua peran (V V V).
  [SUMBER_DAYA.CEK_STOK]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Ubah master barang (nama, barcode, satuan, stok minimum) & harga:
  // Pemilik V — pemilik toko yang mengatur data barang; Penerus Usaha L (memantau); Kasir –.
  [SUMBER_DAYA.MASTER_BARANG]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: LIHAT,
  },
  [SUMBER_DAYA.HARGA_BARANG]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: LIHAT,
  },
  // Stok opname & persetujuan: hanya Penerus Usaha (V).
  [SUMBER_DAYA.OPNAME]: {
    [PERAN.PEMILIK]: null,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  [SUMBER_DAYA.OPNAME_SETUJUI]: {
    [PERAN.PEMILIK]: null,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Hutang pemasok: Pemilik L, Kasir –, Penerus V.
  [SUMBER_DAYA.HUTANG_PEMASOK]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Pengeluaran: Pemilik L, Kasir V, Penerus V.
  [SUMBER_DAYA.PENGELUARAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Rekap harian: Pemilik L, Kasir V, Penerus V.
  [SUMBER_DAYA.REKAP_HARIAN]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: UBAH,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Pembatalan transaksi (BR-13): hanya Penerus Usaha.
  [SUMBER_DAYA.PEMBATALAN]: {
    [PERAN.PEMILIK]: null,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Laporan & ekspor: Pemilik V, Kasir –, Penerus V.
  [SUMBER_DAYA.LAPORAN]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  [SUMBER_DAYA.EKSPOR]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: UBAH,
  },
  // Kelola pengguna & hak akses: hanya Pemilik.
  [SUMBER_DAYA.KELOLA_PENGGUNA]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: null,
  },
  // Riwayat aktivitas: hanya Pemilik.
  [SUMBER_DAYA.RIWAYAT_AKTIVITAS]: {
    [PERAN.PEMILIK]: UBAH,
    [PERAN.KASIR]: null,
    [PERAN.PENERUS_USAHA]: null,
  },
  // Pendukung (semua peran, hanya melihat).
  [SUMBER_DAYA.NOTIFIKASI]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: LIHAT,
    [PERAN.PENERUS_USAHA]: LIHAT,
  },
  [SUMBER_DAYA.DAFTAR_BELANJA]: {
    [PERAN.PEMILIK]: LIHAT,
    [PERAN.KASIR]: LIHAT,
    [PERAN.PENERUS_USAHA]: LIHAT,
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
