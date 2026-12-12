import { describe, expect, it } from "vitest";
import { LABEL_PERAN, PERAN, SEMUA_PERAN, peranValid } from "./peran";

describe("matriks peran", () => {
  it("memiliki tiga peran yang dikenali", () => {
    expect(SEMUA_PERAN).toEqual([
      PERAN.PEMILIK,
      PERAN.KASIR,
      PERAN.PENERUS_USAHA,
    ]);
  });

  it("menolak nama peran yang tidak terdaftar", () => {
    expect(peranValid("admin")).toBe(false);
    expect(peranValid("kasir")).toBe(true);
  });

  it("memiliki label untuk setiap peran", () => {
    for (const peran of SEMUA_PERAN) {
      expect(LABEL_PERAN[peran].length).toBeGreaterThan(0);
    }
  });
});
