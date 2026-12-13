import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Penegakan hak akses di sisi server (lapisan kedua). Uji ini memakai `requireIzin`
 * ASLI + peta izin ASLI, dan hanya mengganti `getSesi()` agar kita bisa mengatur
 * peran. Untuk SETIAP sumber daya × peran × tingkat ("lihat"/"ubah") dipastikan:
 * - peran yang berhak → permintaan lolos (resolve),
 * - peran yang tidak berhak → ditolak GalatHttp 403 (kode "akses_ditolak").
 *
 * Inilah jawaban atas "cek akses langsung ke endpoint": semua Route Handler
 * memanggil `requireIzin`, sehingga matriks ini menentukan diterima/ditolaknya.
 */

const sesi = vi.hoisted(() => ({ nilai: null as unknown }));

vi.mock("./session", () => ({
  getSesi: vi.fn(async () => sesi.nilai),
}));

import { getSesi, type Sesi } from "./session";
import { AKSES, SUMBER_DAYA, akses } from "./izin";
import { PERAN, SEMUA_PERAN, type NamaPeran } from "./peran";
import { requireIzin } from "./rbac";

function sesiUntuk(peran: NamaPeran): Sesi {
  return {
    idPengguna: 1,
    nama: "Uji",
    username: "uji",
    peran,
    kedaluwarsa: Math.floor(Date.now() / 1000) + 3600,
  };
}

beforeEach(() => {
  vi.mocked(getSesi).mockReset();
});

describe("belum masuk → 401", () => {
  it("requireIzin menolak bila tidak ada sesi", async () => {
    vi.mocked(getSesi).mockResolvedValue(null);
    await expect(requireIzin(SUMBER_DAYA.DASBOR, "lihat")).rejects.toMatchObject({
      status: 401,
      kode: "belum_masuk",
    });
  });
});

describe("tingkat 'lihat' — peran berhak membuka, selainnya 403", () => {
  for (const sumber of Object.values(SUMBER_DAYA)) {
    for (const peran of SEMUA_PERAN) {
      const boleh = akses(peran, sumber) !== null;
      it(`${peran} · lihat ${sumber} → ${boleh ? "dizinkan" : "ditolak"}`, async () => {
        vi.mocked(getSesi).mockResolvedValue(sesiUntuk(peran));
        if (boleh) {
          await expect(requireIzin(sumber, "lihat")).resolves.toMatchObject({ peran });
        } else {
          await expect(requireIzin(sumber, "lihat")).rejects.toMatchObject({
            status: 403,
            kode: "akses_ditolak",
          });
        }
      });
    }
  }
});

describe("tingkat 'ubah' — hanya peran ber-'ubah' yang lolos, selainnya 403", () => {
  for (const sumber of Object.values(SUMBER_DAYA)) {
    for (const peran of SEMUA_PERAN) {
      const boleh = akses(peran, sumber) === AKSES.UBAH;
      it(`${peran} · ubah ${sumber} → ${boleh ? "dizinkan" : "ditolak"}`, async () => {
        vi.mocked(getSesi).mockResolvedValue(sesiUntuk(peran));
        if (boleh) {
          await expect(requireIzin(sumber, "ubah")).resolves.toMatchObject({ peran });
        } else {
          await expect(requireIzin(sumber, "ubah")).rejects.toMatchObject({
            status: 403,
            kode: "akses_ditolak",
          });
        }
      });
    }
  }
});

describe("contoh kunci peran (Tabel 4.10)", () => {
  it("kasir berhenti di 'lihat' saat mencoba ubah harga (403)", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.KASIR));
    await expect(requireIzin(SUMBER_DAYA.HARGA_BARANG, "ubah")).rejects.toMatchObject({
      status: 403,
    });
  });

  it("pemilik hanya boleh melihat penjualan, bukan mengubah (403)", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.PEMILIK));
    await expect(requireIzin(SUMBER_DAYA.PENJUALAN, "lihat")).resolves.toBeTruthy();
    await expect(requireIzin(SUMBER_DAYA.PENJUALAN, "ubah")).rejects.toMatchObject({
      status: 403,
    });
  });

  it("hanya penerus usaha yang boleh membatalkan transaksi", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.PENERUS_USAHA));
    await expect(requireIzin(SUMBER_DAYA.PEMBATALAN, "ubah")).resolves.toBeTruthy();

    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.PEMILIK));
    await expect(requireIzin(SUMBER_DAYA.PEMBATALAN, "ubah")).rejects.toMatchObject({
      status: 403,
    });
  });

  it("hanya pemilik yang boleh mengelola pengguna & riwayat aktivitas", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.KASIR));
    await expect(requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "lihat")).rejects.toMatchObject({
      status: 403,
    });
    await expect(requireIzin(SUMBER_DAYA.RIWAYAT_AKTIVITAS, "lihat")).rejects.toMatchObject({
      status: 403,
    });

    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.PEMILIK));
    await expect(requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "ubah")).resolves.toBeTruthy();
  });

  it("penerus usaha tidak boleh mengelola pengguna & riwayat aktivitas", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.PENERUS_USAHA));
    await expect(requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "lihat")).rejects.toMatchObject({
      status: 403,
    });
    await expect(requireIzin(SUMBER_DAYA.RIWAYAT_AKTIVITAS, "lihat")).rejects.toMatchObject({
      status: 403,
    });
  });

  it("kasir boleh menjual (ubah penjualan)", async () => {
    vi.mocked(getSesi).mockResolvedValue(sesiUntuk(PERAN.KASIR));
    await expect(requireIzin(SUMBER_DAYA.PENJUALAN, "ubah")).resolves.toBeTruthy();
  });
});
