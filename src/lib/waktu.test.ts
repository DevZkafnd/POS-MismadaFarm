import { expect, it } from "vitest";
import { tanggalJakarta } from "./waktu";

it("pukul 06.30 WIB sudah masuk tanggal hari itu walau di UTC masih kemarin", () => {
  expect(tanggalJakarta(new Date("2026-12-28T23:30:00Z"))).toBe("2026-12-29");
  expect(tanggalJakarta(new Date("2026-12-29T16:59:00Z"))).toBe("2026-12-29");
  expect(tanggalJakarta(new Date("2026-12-29T17:00:00Z"))).toBe("2026-12-30");
});
