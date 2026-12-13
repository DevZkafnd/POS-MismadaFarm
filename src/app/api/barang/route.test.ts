import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

/**
 * Regresi Y1 (Fase 2): `POST /api/barang` pernah hanya memakai `butuhSesi()`
 * sehingga kasir bisa menambah barang lewat API. Uji ini memastikan endpoint
 * menegakkan hak akses lewat peta izin terpusat: `requireIzin(MASTER_BARANG, "ubah")`
 * — hanya Pemilik yang berhak (pemilik toko yang mengatur data barang).
 *
 * Lapisan bawah (rbac, http, next/server) dipalsukan agar uji fokus pada hak akses.
 */

const rbac = vi.hoisted(() => ({ requireIzin: vi.fn(), butuhSesi: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

vi.mock("@/lib/auth/rbac", () => ({
  requireIzin: rbac.requireIzin,
  butuhSesi: rbac.butuhSesi,
}));

vi.mock("@/lib/http", () => {
  class GalatHttp extends Error {
    constructor(
      readonly status: number,
      readonly kode: string,
      pesan: string,
    ) {
      super(pesan);
      this.name = "GalatHttp";
    }
  }
  return {
    GalatHttp,
    butuhDb: () => ({}),
    responsGalat: (galat: unknown) =>
      Response.json(
        { pesan: "galat" },
        { status: galat instanceof GalatHttp ? galat.status : 500 },
      ),
  };
});

import { GalatHttp } from "@/lib/http";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { POST } from "./route";

const reqKosong = { json: async () => ({}) } as unknown as NextRequest;

describe("POST /api/barang — hak akses (regresi Y1)", () => {
  beforeEach(() => {
    rbac.requireIzin.mockReset();
    rbac.butuhSesi.mockReset();
  });

  it("menegakkan peran lewat requireIzin(MASTER_BARANG, 'ubah')", async () => {
    rbac.requireIzin.mockResolvedValue({ peran: "pemilik" });
    await POST(reqKosong);
    expect(rbac.requireIzin).toHaveBeenCalledTimes(1);
    expect(rbac.requireIzin).toHaveBeenCalledWith(SUMBER_DAYA.MASTER_BARANG, "ubah");
    // Penjagaan sesi lama tidak lagi dipakai di jalur ini.
    expect(rbac.butuhSesi).not.toHaveBeenCalled();
  });

  it("menolak kasir/penerus usaha dengan HTTP 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await POST(reqKosong);
    expect(res.status).toBe(403);
  });
});
