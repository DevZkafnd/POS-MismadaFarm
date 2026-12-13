import { describe, expect, it } from "vitest";
import { AKSES, SUMBER_DAYA, akses, bolehLihat, bolehUbah, peranYangBoleh } from "./izin";
import { PERAN, SEMUA_PERAN, type NamaPeran } from "./peran";

/**
 * Kunci kebenaran Tabel 4.10 proposal. Bila peta izin diubah tanpa sengaja,
 * uji ini gagal — sehingga hak akses aplikasi tetap sama dengan proposal.
 *
 * V → "ubah", L → "lihat", – → null.
 */
const V = AKSES.UBAH;
const L = AKSES.LIHAT;

const HARAPAN: Record<
  (typeof SUMBER_DAYA)[keyof typeof SUMBER_DAYA],
  Record<NamaPeran, string | null>
> = {
  [SUMBER_DAYA.DASBOR]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.PENJUALAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.RETUR_PELANGGAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.RETUR_PEMASOK]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.KASBON]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.PENERIMAAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.TITIP_JUAL]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.CEK_STOK]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  // Master barang & harga diatur Pemilik (Penerus Usaha hanya memantau) — permintaan pemilik toko.
  [SUMBER_DAYA.MASTER_BARANG]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: L },
  [SUMBER_DAYA.HARGA_BARANG]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: L },
  [SUMBER_DAYA.OPNAME]: { [PERAN.PEMILIK]: null, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.OPNAME_SETUJUI]: { [PERAN.PEMILIK]: null, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.HUTANG_PEMASOK]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.PENGELUARAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.REKAP_HARIAN]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: V, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.PEMBATALAN]: { [PERAN.PEMILIK]: null, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.LAPORAN]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.EKSPOR]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: V },
  [SUMBER_DAYA.KELOLA_PENGGUNA]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: null },
  [SUMBER_DAYA.RIWAYAT_AKTIVITAS]: { [PERAN.PEMILIK]: V, [PERAN.KASIR]: null, [PERAN.PENERUS_USAHA]: null },
  [SUMBER_DAYA.NOTIFIKASI]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: L, [PERAN.PENERUS_USAHA]: L },
  [SUMBER_DAYA.DAFTAR_BELANJA]: { [PERAN.PEMILIK]: L, [PERAN.KASIR]: L, [PERAN.PENERUS_USAHA]: L },
};

describe("PETA IZIN = Tabel 4.10", () => {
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
    expect(bolehUbah(PERAN.PEMILIK, SUMBER_DAYA.PENJUALAN)).toBe(false); // hanya lihat
    expect(bolehUbah(PERAN.PENERUS_USAHA, SUMBER_DAYA.PEMBATALAN)).toBe(true);
    expect(bolehUbah(PERAN.PEMILIK, SUMBER_DAYA.PEMBATALAN)).toBe(false);
  });

  it("pembatalan hanya untuk Penerus Usaha", () => {
    expect(peranYangBoleh(SUMBER_DAYA.PEMBATALAN, AKSES.UBAH)).toEqual([PERAN.PENERUS_USAHA]);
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
