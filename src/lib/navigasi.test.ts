import { describe, expect, it } from "vitest";
import { PERAN } from "@/lib/auth/peran";
import { MENU, bolehMenu, menuUntuk, type ItemMenu } from "./navigasi";

/**
 * Lapisan UI (menu sidebar). Menu hanya tampil bila peran berhak, sesuai peta izin
 * terpusat. Ini memastikan "tombol/menu disembunyikan" untuk peran yang hanya
 * boleh "lihat" atau tidak berhak sama sekali.
 */

function tautan(item: ItemMenu): string {
  return item.href;
}

const HARAPAN: Record<string, string[]> = {
  // Pemilik: banyak "lihat" + penuh (laporan, log, pengguna). Tidak ada opname & jual.
  [PERAN.PEMILIK]: [
    "/belanja",
    "/penerimaan",
    "/barang",
    "/titip",
    "/transaksi",
    "/kasbon",
    "/retur",
    "/rekap",
    "/laporan",
    "/keuangan",
    "/notifikasi",
    "/log",
    "/pengguna",
  ],
  // Kasir: operasional harian. Tidak ada opname, laporan, log, pengguna.
  [PERAN.KASIR]: [
    "/belanja",
    "/penerimaan",
    "/barang",
    "/titip",
    "/jual",
    "/transaksi",
    "/kasbon",
    "/retur",
    "/rekap",
    "/keuangan",
    "/notifikasi",
  ],
  // Penerus usaha: hampir semua operasional + laporan. Tidak ada log & pengguna.
  [PERAN.PENERUS_USAHA]: [
    "/belanja",
    "/penerimaan",
    "/barang",
    "/opname",
    "/titip",
    "/jual",
    "/transaksi",
    "/kasbon",
    "/retur",
    "/rekap",
    "/laporan",
    "/keuangan",
    "/notifikasi",
  ],
};

describe("menu sidebar per peran (Tabel 4.10)", () => {
  for (const peran of Object.values(PERAN)) {
    it(`daftar menu ${peran}`, () => {
      expect(menuUntuk(peran).map(tautan)).toEqual(HARAPAN[peran]);
    });
  }

  it("menu 'ubah'-saja (Jual Barang) disembunyikan dari Pemilik", () => {
    const jual = MENU.find((m) => m.href === "/jual")!;
    expect(jual.butuh).toBe("ubah");
    expect(bolehMenu(PERAN.PEMILIK, jual)).toBe(false);
    expect(bolehMenu(PERAN.KASIR, jual)).toBe(true);
    expect(bolehMenu(PERAN.PENERUS_USAHA, jual)).toBe(true);
  });

  it("Hitung Stok & Riwayat Aktivitas & Kelola Pengguna hanya untuk yang berhak", () => {
    const opname = MENU.find((m) => m.href === "/opname")!;
    expect(bolehMenu(PERAN.PENERUS_USAHA, opname)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, opname)).toBe(false);
    expect(bolehMenu(PERAN.PEMILIK, opname)).toBe(false);

    const log = MENU.find((m) => m.href === "/log")!;
    expect(bolehMenu(PERAN.PEMILIK, log)).toBe(true);
    expect(bolehMenu(PERAN.PENERUS_USAHA, log)).toBe(false);

    const pengguna = MENU.find((m) => m.href === "/pengguna")!;
    expect(bolehMenu(PERAN.PEMILIK, pengguna)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, pengguna)).toBe(false);
    expect(bolehMenu(PERAN.PENERUS_USAHA, pengguna)).toBe(false);
  });

  it("Laporan disembunyikan dari Kasir, tampil untuk Pemilik & Penerus", () => {
    const laporan = MENU.find((m) => m.href === "/laporan")!;
    expect(bolehMenu(PERAN.PEMILIK, laporan)).toBe(true);
    expect(bolehMenu(PERAN.PENERUS_USAHA, laporan)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, laporan)).toBe(false);
  });

  it("Riwayat Transaksi tampil untuk semua peran (Pemilik hanya melihat)", () => {
    const trx = MENU.find((m) => m.href === "/transaksi")!;
    expect(bolehMenu(PERAN.PEMILIK, trx)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, trx)).toBe(true);
    expect(bolehMenu(PERAN.PENERUS_USAHA, trx)).toBe(true);
  });
});
