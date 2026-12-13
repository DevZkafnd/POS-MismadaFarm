import { describe, expect, it } from "vitest";
import { AKSES, SUMBER_DAYA, akses, bolehLihat, bolehUbah, peranYangBoleh } from "./izin";
import { PERAN, SEMUA_PERAN, type NamaPeran } from "./peran";

/**
 * Kunci kebenaran peta izin (dua peran: Pemilik & Kasir). Bila peta izin
 * diubah tanpa sengaja, uji ini gagal — sehingga hak akses aplikasi tetap sama.
 *
 * Catatan: peran penerus_usaha dihapus; seluruh haknya dialihkan ke Pemilik.
 *
 * V → "ubah", L → "lihat", – → null.
 */
const V = AKSES.UBAH;
const L = AKSES.LIHAT;

const HARAPAN: Record<
  (typeof SUMBER_DAYA)[keyof typeof SUMBER_DAYA],
  Record<NamaPeran, string | null>
> = {
  [SUMBER_DAYA.DASBOR]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V },
  // Penjualan: hanya Kasir yang menjual; Pemilik hanya melihat.
  [SUMBER_DAYA.PENJUALAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V },
  [SUMBER_DAYA.RETUR_PELANGGAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V },
  [SUMBER_DAYA.RETUR_PEMASOK]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.KASBON]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V },
  // Pengadaan (penerimaan/titip/belanja) & pengeluaran: hanya Pemilik.
  [SUMBER_DAYA.PENERIMAAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.TITIP_JUAL]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.CEK_STOK]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V },
  // Master barang & harga: hanya Pemilik.
  [SUMBER_DAYA.MASTER_BARANG]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.HARGA_BARANG]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.OPNAME]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.OPNAME_SETUJUI]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.HUTANG_PEMASOK]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.PENGELUARAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.REKAP_HARIAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V },
  [SUMBER_DAYA.PEMBATALAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.LAPORAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.EKSPOR]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.KELOLA_PENGGUNA]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.RIWAYAT_AKTIVITAS]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
  [SUMBER_DAYA.NOTIFIKASI]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: L },
  [SUMBER_DAYA.DAFTAR_BELANJA]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null },
};

describe("PETA IZIN (dua peran: Pemilik & Kasir)", () => {
  for (const sumber of Object.values(SUMBER_DAYA)) {
    for (const peran of SEMUA_PERAN) {
      const harapan = HARAPAN[sumber][peran];
      const label = harapan === null ? "ditolak" : harapan;
      it(`${peran} · ${sumber} → ${label}`, () => {
        expect(akses(peran, sumber)).toBe(harapan);
      });
    }
  }
});

describe("turunan peta izin", () => {
  it("bolehLihat benar untuk 'lihat' maupun 'ubah', salah untuk null", () => {
    expect(bolehLihat(PERAN.PEMILIK, SUMBER_DAYA.PENJUALAN)).toBe(true); // lihat
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.PENJUALAN)).toBe(true); // ubah
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.LAPORAN)).toBe(false); // null
  });

  it("bolehUbah hanya benar untuk 'ubah'", () => {
    expect(bolehUbah(PERAN.KASIR, SUMBER_DAYA.PENJUALAN)).toBe(true);
    expect(bolehUbah(PERAN.PEMILIK, SUMBER_DAYA.PENJUALAN)).toBe(false); // Pemilik tidak menjual
    expect(bolehUbah(PERAN.PEMILIK, SUMBER_DAYA.PEMBATALAN)).toBe(true);
    expect(bolehUbah(PERAN.KASIR, SUMBER_DAYA.PEMBATALAN)).toBe(false);
    expect(bolehUbah(PERAN.KASIR, SUMBER_DAYA.LAPORAN)).toBe(false); // null
  });

  it("Pemilik tidak menjual: hanya melihat penjualan, Kasir yang ber-'ubah'", () => {
    expect(peranYangBoleh(SUMBER_DAYA.PENJUALAN, AKSES.UBAH)).toEqual([PERAN.KASIR]);
  });

  it("pengadaan (penerimaan, titip jual, belanja) & pengeluaran hanya untuk Pemilik", () => {
    expect(peranYangBoleh(SUMBER_DAYA.PENERIMAAN, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
    expect(peranYangBoleh(SUMBER_DAYA.TITIP_JUAL, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
    expect(peranYangBoleh(SUMBER_DAYA.DAFTAR_BELANJA, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
    expect(peranYangBoleh(SUMBER_DAYA.PENGELUARAN, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);

    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.PENERIMAAN)).toBe(false);
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.TITIP_JUAL)).toBe(false);
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.DAFTAR_BELANJA)).toBe(false);
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.PENGELUARAN)).toBe(false);
  });

  it("pembatalan hanya untuk Pemilik", () => {
    expect(peranYangBoleh(SUMBER_DAYA.PEMBATALAN, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
  });

  it("kelola pengguna & riwayat aktivitas hanya untuk Pemilik", () => {
    expect(peranYangBoleh(SUMBER_DAYA.KELOLA_PENGGUNA, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
    expect(peranYangBoleh(SUMBER_DAYA.RIWAYAT_AKTIVITAS, AKSES.UBAH)).toEqual([PERAN.PEMILIK]);
  });

  it("kasir tidak boleh retur pemasok, hutang pemasok, laporan", () => {
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.RETUR_PEMASOK)).toBe(false);
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.HUTANG_PEMASOK)).toBe(false);
    expect(bolehLihat(PERAN.KASIR, SUMBER_DAYA.LAPORAN)).toBe(false);
  });
});
