import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Gerbang hak akses endpoint pembatalan transaksi (BR-13 / FR-17).
 * Endpoint WAJIB memanggil `requireIzin(PEMBATALAN, "ubah")` sehingga hanya
 * Penerus Usaha yang lolos; Pemilik & Kasir ditolak 403 (Tabel 4.10).
 */

const rbac = vi.hoisted(() => ({ requireIzin: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

vi.mock("@/lib/auth/rbac", () => ({ requireIzin: rbac.requireIzin }));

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
    bacaJson: (req: Request) => req.json(),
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

const ID_VALID = "11111111-1111-1111-1111-111111111111";
const ctx = { params: Promise.resolve({ id: ID_VALID }) };
const req = { json: async () => ({ alasan: "salah catat" }) } as unknown as Request;

describe("POST /api/transaksi/:id/batal — hak akses", () => {
  beforeEach(() => {
    rbac.requireIzin.mockReset();
  });

  it("meminta izin PEMBATALAN tingkat 'ubah'", async () => {
    rbac.requireIzin.mockResolvedValue({ idPengguna: 1, peran: "penerus_usaha" });
    const res = await POST(req, ctx);
    expect(rbac.requireIzin).toHaveBeenCalledWith(SUMBER_DAYA.PEMBATALAN, "ubah");
    // Lolos gerbang izin → lanjut ke lapisan DB (dipalsukan) → bukan 403.
    expect(res.status).not.toBe(403);
  });

  it("pemilik ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await POST(req, ctx);
    expect(res.status).toBe(403);
  });

  it("kasir ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await POST(req, ctx);
    expect(res.status).toBe(403);
  });
});
