import type { NamaIkon } from "@/components/Ikon";
import { PERAN, type NamaPeran } from "@/lib/auth/peran";

/**
 * Satu sumber menu untuk sidebar (layout) dan kartu Dasbor.
 * Tujuannya: tidak ada lagi layar yang tampil di sidebar tetapi "hilang" di Dasbor (temuan Y3),
 * dan navigasi mengikuti lima tahap journey, bukan daftar fitur.
 * Hak akses per peran tetap dijaga di sini (lapisan UI) — server tetap menolak lewat `requireRole`.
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
  /** Bila kosong, semua peran boleh. Bila diisi, hanya peran tsb. */
  peran?: NamaPeran[];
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
  },
  {
    href: "/penerimaan",
    label: "Penerimaan Barang",
    keterangan: "Catat barang masuk: tunai, kredit, atau titipan.",
    ikon: "penerimaan",
    tahap: 1,
    peran: [PERAN.PEMILIK, PERAN.PENERUS_USAHA],
  },
  // Tahap 2 — Terima & Tata Barang
  {
    href: "/barang",
    label: "Cek Stok & Barang",
    keterangan: "Cari barang, lihat stok dan harga jual.",
    ikon: "barang",
    tahap: 2,
  },
  {
    href: "/opname",
    label: "Hitung Stok",
    keterangan: "Hitung ulang stok fisik, catat bila ada selisih.",
    ikon: "opname",
    tahap: 2,
    peran: [PERAN.PEMILIK, PERAN.PENERUS_USAHA],
  },
  {
    href: "/titip",
    label: "Titip Jual",
    keterangan: "Kelola barang titipan dan bagi hasilnya.",
    ikon: "titip",
    tahap: 2,
    peran: [PERAN.PEMILIK, PERAN.PENERUS_USAHA],
  },
  // Tahap 3 — Jual & Layani
  {
    href: "/jual",
    label: "Jual Barang",
    keterangan: "Catat penjualan: pindai barcode, favorit, atau harga manual.",
    ikon: "jual",
    tahap: 3,
  },
  {
    href: "/kasbon",
    label: "Kasbon",
    keterangan: "Pantau kasbon pelanggan dan catat pelunasan.",
    ikon: "kasbon",
    tahap: 3,
  },
  {
    href: "/retur",
    label: "Retur",
    keterangan: "Catat barang yang dikembalikan pelanggan.",
    ikon: "retur",
    tahap: 3,
  },
  // Tahap 4 — Tutup Toko
  {
    href: "/rekap",
    label: "Rekap Kas Harian",
    keterangan: "Bandingkan uang fisik dengan kas seharusnya.",
    ikon: "rekap",
    tahap: 4,
  },
  // Tahap 5 — Laporan & Evaluasi
  {
    href: "/laporan",
    label: "Laporan",
    keterangan: "Laba-rugi per lini, margin barang, dan ekspor data.",
    ikon: "laporan",
    tahap: 5,
    peran: [PERAN.PEMILIK, PERAN.PENERUS_USAHA],
  },
  {
    href: "/keuangan",
    label: "Keuangan",
    keterangan: "Catat pengeluaran dan bayar hutang pemasok.",
    ikon: "keuangan",
    tahap: 5,
    peran: [PERAN.PEMILIK, PERAN.PENERUS_USAHA],
  },
  {
    href: "/notifikasi",
    label: "Notifikasi",
    keterangan: "Peringatan stok menipis, hampir kedaluwarsa, kasbon jatuh tempo.",
    ikon: "notifikasi",
    tahap: 5,
  },
  {
    href: "/log",
    label: "Riwayat Aktivitas",
    keterangan: "Lihat catatan perubahan data.",
    ikon: "log",
    tahap: 5,
    peran: [PERAN.PEMILIK],
  },
];

/** Menu yang boleh dilihat peran tertentu. */
export function menuUntuk(peran: NamaPeran): ItemMenu[] {
  return MENU.filter((m) => !m.peran || m.peran.includes(peran));
}

/** Menu peran tertentu, dikelompokkan per tahap journey (hanya tahap yang ada isinya). */
export function menuPerTahap(peran: NamaPeran): { tahap: TahapJourney; item: ItemMenu[] }[] {
  const boleh = menuUntuk(peran);
  return TAHAP_JOURNEY.map((tahap) => ({
    tahap,
    item: boleh.filter((m) => m.tahap === tahap.nomor),
  })).filter((g) => g.item.length > 0);
}
