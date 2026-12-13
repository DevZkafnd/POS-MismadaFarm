import { describe, expect, it } from "vitest";
import { skemaPenjualan } from "./penjualan";

const UUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

describe("validasi keamanan payload penjualan", () => {
  it("menolak UUID yang tidak sah", () => {
    const hasil = skemaPenjualan.safeParse({
      idTransaksi: "bukan-uuid",
      metode: "tunai",
      dibayar: 100000,
      items: [],
    });
    expect(hasil.success).toBe(false);
  });

  it("menolak harga dan jumlah negatif", () => {
    const hasil = skemaPenjualan.safeParse({
      idTransaksi: UUID,
      metode: "tunai",
      dibayar: -1,
      items: [
        { idBarang: 1, namaItem: "Beras", jumlah: -1, hargaSatuan: -100, jalurInput: "scan" },
      ],
    });
    expect(hasil.success).toBe(false);
  });

  it("menolak kasbon tanpa pelanggan atau jatuh tempo", () => {
    const hasil = skemaPenjualan.safeParse({
      idTransaksi: UUID,
      metode: "kasbon",
      items: [
        { idBarang: 1, namaItem: "Beras", jumlah: 1, hargaSatuan: 100, jalurInput: "scan" },
      ],
    });
    expect(hasil.success).toBe(false);
  });

  it("menolak item manual yang mencoba menunjuk barang master", () => {
    const hasil = skemaPenjualan.safeParse({
      idTransaksi: UUID,
      metode: "tunai",
      items: [
        {
          idBarang: 1,
          namaItem: "Harga manual",
          jumlah: 1,
          hargaSatuan: 100,
          jalurInput: "manual",
          idLini: 1,
        },
      ],
    });
    expect(hasil.success).toBe(false);
  });
});
