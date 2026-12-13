import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Gerbang hak akses endpoint ubah akun (UC17): nonaktifkan, ganti peran, reset PIN.
 * WAJIB requireIzin(KELOLA_PENGGUNA, "ubah") — hanya Pemilik (Tabel 4.10).
 */

const rbac = vi.hoisted(() => ({ requireIzin: vi.fn() }));

vi.mock("@/lib/auth/rbac", () => ({ requireIzin: rbac.requireIzin }));

vi.mock("@/lib/auth/password", () => ({ hashPin: vi.fn(async (p: string) => `hash:${p}`) }));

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
import { PATCH } from "./route";

const ctx = { params: Promise.resolve({ id: "2" }) };
const req = { json: async () => ({ peran: "kasir" }) } as unknown as Request;

describe("PATCH /api/pengguna/:id — hak akses", () => {
  beforeEach(() => {
    rbac.requireIzin.mockReset();
  });

  it("meminta izin KELOLA_PENGGUNA tingkat 'ubah'", async () => {
    rbac.requireIzin.mockResolvedValue({ idPengguna: 1, peran: "pemilik" });
    const res = await PATCH(req, ctx);
    expect(rbac.requireIzin).toHaveBeenCalledWith(SUMBER_DAYA.KELOLA_PENGGUNA, "ubah");
    expect(res.status).not.toBe(403);
  });

  it("kasir ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await PATCH(req, ctx);
    expect(res.status).toBe(403);
  });

  it("penerus usaha ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await PATCH(req, ctx);
    expect(res.status).toBe(403);
  });
});
