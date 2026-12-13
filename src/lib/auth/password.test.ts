import { describe, expect, it } from "vitest";
import { hashPin, verifikasiPin } from "./password";

describe("pengamanan PIN", () => {
  it("tidak menyimpan PIN asli pada hash", async () => {
    const pin = "123456";
    const hash = await hashPin(pin);

    expect(hash).not.toBe(pin);
    expect(hash).not.toContain(pin);
  });

  it("memverifikasi PIN benar dan menolak PIN salah", async () => {
    const hash = await hashPin("123456");

    await expect(verifikasiPin("123456", hash)).resolves.toBe(true);
    await expect(verifikasiPin("654321", hash)).resolves.toBe(false);
  });
});
