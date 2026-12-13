import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Gerbang hak akses endpoint kelola pengguna (UC17). Hanya Pemilik (Tabel 4.10):
 * - daftar akun  → requireIzin(KELOLA_PENGGUNA, "lihat"),
 * - tambah akun  → requireIzin(KELOLA_PENGGUNA, "ubah").
 * Kasir & Penerus Usaha ditolak 403.
 */

const rbac = vi.hoisted(() => ({ requireIzin: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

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
import { GET, POST } from "./route";

const reqBaru = {
  json: async () => ({ nama: "Kasir Baru", username: "kasir2", pin: "123456", peran: "kasir" }),
} as unknown as Request;

describe("GET /api/pengguna — hak akses", () => {
  beforeEach(() => {
    rbac.requireIzin.mockReset();
  });

  it("meminta izin KELOLA_PENGGUNA tingkat 'lihat'", async () => {
    rbac.requireIzin.mockResolvedValue({ idPengguna: 1, peran: "pemilik" });
    const res = await GET();
    expect(rbac.requireIzin).toHaveBeenCalledWith(SUMBER_DAYA.KELOLA_PENGGUNA, "lihat");
    expect(res.status).not.toBe(403);
  });

  it("kasir ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await GET();
    expect(res.status).toBe(403);
  });

  it("penerus usaha ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await GET();
    expect(res.status).toBe(403);
  });
});

describe("POST /api/pengguna — hak akses", () => {
  beforeEach(() => {
    rbac.requireIzin.mockReset();
  });

  it("meminta izin KELOLA_PENGGUNA tingkat 'ubah'", async () => {
    rbac.requireIzin.mockResolvedValue({ idPengguna: 1, peran: "pemilik" });
    const res = await POST(reqBaru);
    expect(rbac.requireIzin).toHaveBeenCalledWith(SUMBER_DAYA.KELOLA_PENGGUNA, "ubah");
    expect(res.status).not.toBe(403);
  });

  it("kasir ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await POST(reqBaru);
    expect(res.status).toBe(403);
  });

  it("penerus usaha ditolak 403", async () => {
    rbac.requireIzin.mockRejectedValue(new GalatHttp(403, "akses_ditolak", "ditolak"));
    const res = await POST(reqBaru);
    expect(res.status).toBe(403);
  });
});
