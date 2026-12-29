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
  // Pemilik: pengelola & pengawas. Tidak melihat "Jual Barang" (Pemilik tidak menjual).
  [PERAN.PEMILIK]: [
    "/belanja",
    "/penerimaan",
    "/barang",
    "/opname",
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
  // Kasir: tugas harian di warung, termasuk menerima barang dan mencatat pengeluaran.
  [PERAN.KASIR]: [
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
};

describe("menu sidebar per peran", () => {
  for (const peran of Object.values(PERAN)) {
    it(`daftar menu ${peran}`, () => {
      expect(menuUntuk(peran).map(tautan)).toEqual(HARAPAN[peran]);
    });
  }

  it("menu 'ubah'-saja (Jual Barang) hanya terlihat untuk Kasir", () => {
    const jual = MENU.find((m) => m.href === "/jual")!;
    expect(jual.butuh).toBe("ubah");
    expect(bolehMenu(PERAN.PEMILIK, jual)).toBe(false);
    expect(bolehMenu(PERAN.KASIR, jual)).toBe(true);
  });

  it("Penerimaan, Titip Jual, Keuangan tampil untuk Kasir (T-5); Belanja hanya Pemilik", () => {
    for (const href of ["/penerimaan", "/titip", "/keuangan", "/belanja"]) {
      const menu = MENU.find((m) => m.href === href)!;
      expect(bolehMenu(PERAN.PEMILIK, menu)).toBe(true);
      expect(bolehMenu(PERAN.KASIR, menu)).toBe(href !== "/belanja");
    }
  });

  it("Hitung Stok & Riwayat Aktivitas & Kelola Pengguna hanya untuk Pemilik", () => {
    const opname = MENU.find((m) => m.href === "/opname")!;
    expect(bolehMenu(PERAN.PEMILIK, opname)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, opname)).toBe(false);

    const log = MENU.find((m) => m.href === "/log")!;
    expect(bolehMenu(PERAN.PEMILIK, log)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, log)).toBe(false);

    const pengguna = MENU.find((m) => m.href === "/pengguna")!;
    expect(bolehMenu(PERAN.PEMILIK, pengguna)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, pengguna)).toBe(false);
  });

  it("Laporan disembunyikan dari Kasir, tampil untuk Pemilik", () => {
    const laporan = MENU.find((m) => m.href === "/laporan")!;
    expect(bolehMenu(PERAN.PEMILIK, laporan)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, laporan)).toBe(false);
  });

  it("Riwayat Transaksi tampil untuk Pemilik & Kasir", () => {
    const trx = MENU.find((m) => m.href === "/transaksi")!;
    expect(bolehMenu(PERAN.PEMILIK, trx)).toBe(true);
    expect(bolehMenu(PERAN.KASIR, trx)).toBe(true);
  });
});
