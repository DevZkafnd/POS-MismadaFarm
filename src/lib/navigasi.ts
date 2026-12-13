import type { NamaIkon } from "@/components/Ikon";
import {
  bolehLihat,
  bolehUbah,
  SUMBER_DAYA,
  type SumberDaya,
  type TingkatAkses,
} from "@/lib/auth/izin";
import type { NamaPeran } from "@/lib/auth/peran";

/**
 * Satu sumber menu untuk sidebar (layout) dan kartu Dasbor.
 * Tujuannya: tidak ada lagi layar yang tampil di sidebar tetapi "hilang" di Dasbor (temuan Y3),
 * dan navigasi mengikuti lima tahap journey, bukan daftar fitur.
 * Visibilitas menu mengikuti PETA IZIN terpusat (src/lib/auth/izin.ts); server
 * tetap menolak lewat `requireIzin`.
 */

export type NomorTahap = 1 | 2 | 3 | 4 | 5;

export type TahapJourney = { nomor: NomorTahap; nama: string; ikon: NamaIkon };

/** Lima tahap journey (sama dengan gambar journey map & 03-journey-ke-layar.md). */
export const TAHAP_JOURNEY: TahapJourney[] = [
  { nomor: 1, nama: "Belanja & Pengadaan", ikon: "belanja" },
  { nomor: 2, nama: "Terima & Tata Barang", ikon: "penerimaan" },
  { nomor: 3, nama: "Jual & Layani", ikon: "jual" },
  { nomor: 4, nama: "Tutup Toko", ikon: "rekap" },
  { nomor: 5, nama: "Laporan & Evaluasi", ikon: "laporan" },
];

export type ItemMenu = {
  href: string;
  label: string;
  keterangan: string;
  ikon: NamaIkon;
  tahap: NomorTahap;
  /** Sumber daya pada PETA IZIN yang mengatur menu ini. */
  sumber: SumberDaya;
  /** Tingkat minimum agar menu tampil (default "lihat"). */
  butuh?: TingkatAkses;
};

/**
 * Daftar menu lengkap. Urutan mengikuti lima tahap journey.
 * Label memakai istilah sehari-hari (NFR-01); "lini usaha", "opname", dsb. diganti.
 */
export const MENU: ItemMenu[] = [
  // Tahap 1 — Belanja & Pengadaan
  {
    href: "/belanja",
    label: "Daftar Belanja",
    keterangan: "Catat barang yang perlu dibeli.",
    ikon: "belanja",
    tahap: 1,
    sumber: SUMBER_DAYA.DAFTAR_BELANJA,
  },
  {
    href: "/penerimaan",
    label: "Penerimaan Barang",
    keterangan: "Catat barang masuk: tunai, kredit, atau titipan.",
    ikon: "penerimaan",
    tahap: 1,
    sumber: SUMBER_DAYA.PENERIMAAN,
  },
  // Tahap 2 — Terima & Tata Barang
  {
    href: "/barang",
    label: "Cek Stok & Barang",
    keterangan: "Cari barang, lihat stok dan harga jual.",
    ikon: "barang",
    tahap: 2,
    sumber: SUMBER_DAYA.CEK_STOK,
  },
  {
    href: "/opname",
    label: "Hitung Stok",
    keterangan: "Hitung ulang stok fisik, catat bila ada selisih.",
    ikon: "opname",
    tahap: 2,
    sumber: SUMBER_DAYA.OPNAME,
  },
  {
    href: "/titip",
    label: "Titip Jual",
    keterangan: "Kelola barang titipan dan bagi hasilnya.",
    ikon: "titip",
    tahap: 2,
    sumber: SUMBER_DAYA.TITIP_JUAL,
  },
  // Tahap 3 — Jual & Layani
  {
    href: "/jual",
    label: "Jual Barang",
    keterangan: "Catat penjualan: pindai barcode, pilih dari katalog, atau harga manual.",
    ikon: "jual",
    tahap: 3,
    sumber: SUMBER_DAYA.PENJUALAN,
    butuh: "ubah",
  },
  {
    href: "/transaksi",
    label: "Riwayat Transaksi",
    keterangan: "Lihat daftar penjualan dan batalkan bila perlu.",
    ikon: "jual",
    tahap: 3,
    sumber: SUMBER_DAYA.PENJUALAN,
  },
  {
    href: "/kasbon",
    label: "Kasbon",
    keterangan: "Pantau kasbon pelanggan dan catat pelunasan.",
    ikon: "kasbon",
    tahap: 3,
    sumber: SUMBER_DAYA.KASBON,
  },
  {
    href: "/retur",
    label: "Retur",
    keterangan: "Catat barang yang dikembalikan pelanggan.",
    ikon: "retur",
    tahap: 3,
    sumber: SUMBER_DAYA.RETUR_PELANGGAN,
  },
  // Tahap 4 — Tutup Toko
  {
    href: "/rekap",
    label: "Rekap Kas Harian",
    keterangan: "Bandingkan uang fisik dengan kas seharusnya.",
    ikon: "rekap",
    tahap: 4,
    sumber: SUMBER_DAYA.REKAP_HARIAN,
  },
  // Tahap 5 — Laporan & Evaluasi
  {
    href: "/laporan",
    label: "Laporan",
    keterangan: "Laba-rugi per lini, margin barang, dan ekspor data.",
    ikon: "laporan",
    tahap: 5,
    sumber: SUMBER_DAYA.LAPORAN,
  },
  {
    href: "/keuangan",
    label: "Keuangan",
    keterangan: "Catat pengeluaran dan bayar hutang pemasok.",
    ikon: "keuangan",
    tahap: 5,
    sumber: SUMBER_DAYA.PENGELUARAN,
  },
  {
    href: "/notifikasi",
    label: "Notifikasi",
    keterangan: "Peringatan stok menipis, hampir kedaluwarsa, kasbon jatuh tempo.",
    ikon: "notifikasi",
    tahap: 5,
    sumber: SUMBER_DAYA.NOTIFIKASI,
  },
  {
    href: "/log",
    label: "Riwayat Aktivitas",
    keterangan: "Lihat catatan perubahan data.",
    ikon: "log",
    tahap: 5,
    sumber: SUMBER_DAYA.RIWAYAT_AKTIVITAS,
  },
  {
    href: "/pengguna",
    label: "Kelola Pengguna",
    keterangan: "Tambah akun, atur peran, nonaktifkan, dan reset PIN.",
    ikon: "akun",
    tahap: 5,
    sumber: SUMBER_DAYA.KELOLA_PENGGUNA,
  },
];

/** Apakah peran boleh melihat satu item menu (memakai peta izin terpusat). */
export function bolehMenu(peran: NamaPeran, item: ItemMenu): boolean {
  return item.butuh === "ubah" ? bolehUbah(peran, item.sumber) : bolehLihat(peran, item.sumber);
}

/** Menu yang boleh dilihat peran tertentu. */
export function menuUntuk(peran: NamaPeran): ItemMenu[] {
  return MENU.filter((m) => bolehMenu(peran, m));
}

/** Menu peran tertentu, dikelompokkan per tahap journey (hanya tahap yang ada isinya). */
export function menuPerTahap(peran: NamaPeran): { tahap: TahapJourney; item: ItemMenu[] }[] {
  const boleh = menuUntuk(peran);
  return TAHAP_JOURNEY.map((tahap) => ({
    tahap,
    item: boleh.filter((m) => m.tahap === tahap.nomor),
  })).filter((g) => g.item.length > 0);
}
