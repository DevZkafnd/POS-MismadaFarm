import { describe, expect, it } from "vitest";
import { BarcodeFormat } from "@zxing/library";
import { FORMAT_BARCODE, pendeteksiBawaanLayak, pilihFormat } from "./format";
import { buatIndeks, cariDiIndeks } from "./indeks";
import { kameraBerikutnya, pesanGalatKamera, pilihanZoom, pilihKameraUtama } from "./kamera";
import { JEDA_KODE_SAMA_MS, PenyaringPindai } from "./penyaring";
import { BINGKAI, hitungArea } from "./roi";
import { bacaGambar, FORMAT_CADANGAN } from "./zxing";

const A = "8991002101234";
const B = "0899100210123";

describe("penyaring anti-dobel (K-01)", () => {
  it("barcode yang sama dalam jeda hanya dihitung sekali", () => {
    const p = new PenyaringPindai();
    expect(p.terima(A, 0)).toBe(true);
    expect(p.terima(A, 150)).toBe(false);
    expect(p.terima(A, JEDA_KODE_SAMA_MS - 1)).toBe(false);
  });

  it("barang yang terus dipegang di depan kamera tetap satu", () => {
    const p = new PenyaringPindai();
    let diterima = 0;
    for (let t = 0; t <= 6000; t += 120) if (p.terima(A, t)) diterima++;
    expect(diterima).toBe(1);
  });

  it("barang yang dipindai lagi setelah jeda dihitung lagi", () => {
    const p = new PenyaringPindai();
    expect(p.terima(A, 0)).toBe(true);
    expect(p.terima(A, JEDA_KODE_SAMA_MS)).toBe(true);
  });

  it("barang berbeda langsung diterima, dan dua barang di layar tidak saling mengulang", () => {
    const p = new PenyaringPindai();
    const hasil = [0, 120, 240, 360, 480].map((t, i) => p.terima(i % 2 ? B : A, t));
    expect(hasil).toEqual([true, true, false, false, false]);
  });

  it("kode tak dikenal harus terbaca dua kali berturut-turut", () => {
    const p = new PenyaringPindai();
    expect(p.terima("01234565", 0, false)).toBe(false);
    expect(p.terima("99999", 120, false)).toBe(false);
    expect(p.terima("99999", 240, false)).toBe(true);
  });
});

describe("indeks barcode lokal (U-02, U-03)", () => {
  const indeks = buatIndeks([
    { kodeBarcode: B, nama: "berawalan nol" },
    { kodeBarcode: A, nama: "biasa" },
    { kodeBarcode: null, nama: "tanpa barcode" },
    { kodeBarcode: "  ", nama: "spasi" },
  ]);

  it("menemukan barang terdaftar, termasuk barcode berawalan nol", () => {
    expect(cariDiIndeks(indeks, ` ${A} `)?.nama).toBe("biasa");
    expect(cariDiIndeks(indeks, B)?.nama).toBe("berawalan nol");
  });

  it("menyamakan UPC-A 12 angka dengan EAN-13 berawalan nol", () => {
    expect(cariDiIndeks(indeks, B.slice(1))?.nama).toBe("berawalan nol");
  });

  it("barcode tak terdaftar atau kosong tidak menemukan apa pun", () => {
    expect(cariDiIndeks(indeks, "1234567890123")).toBeNull();
    expect(cariDiIndeks(indeks, "")).toBeNull();
    expect(indeks.size).toBe(2);
  });
});

describe("pemilihan format", () => {
  it("hanya enam format yang dipakai, sama untuk pembaca cadangan", () => {
    expect([...FORMAT_BARCODE]).toEqual([
      "ean_13",
      "ean_8",
      "upc_a",
      "upc_e",
      "code_128",
      "qr_code",
    ]);
    expect(FORMAT_CADANGAN).toEqual([
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
      BarcodeFormat.QR_CODE,
    ]);
  });

  it("membuang format di luar daftar dan beralih ke cadangan bila EAN-13 tidak ada", () => {
    expect(pilihFormat(["qr_code", "pdf417", "ean_13"])).toEqual(["ean_13", "qr_code"]);
    expect(pendeteksiBawaanLayak(["ean_13", "qr_code"])).toBe(true);
    expect(pendeteksiBawaanLayak(["qr_code"])).toBe(false);
    expect(pendeteksiBawaanLayak([])).toBe(false);
  });
});

describe("pemilihan kamera", () => {
  const k = (deviceId: string, label: string) => ({ deviceId, label, kind: "videoinput" });

  it("memilih lensa belakang bernomor terkecil di Android", () => {
    const d = [
      k("depan", "camera2 1, facing front"),
      k("makro", "camera2 3, facing back"),
      k("utama", "camera2 0, facing back"),
    ];
    expect(pilihKameraUtama(d)?.deviceId).toBe("utama");
  });

  it("menghindari lensa ultra-wide, makro, dan tele", () => {
    const d = [
      k("uw", "Back Ultra Wide Camera"),
      k("tele", "Back Telephoto Camera"),
      k("ok", "Back Camera"),
    ];
    expect(pilihKameraUtama(d)?.deviceId).toBe("ok");
  });

  it("tidak menebak bila label kosong", () => {
    expect(pilihKameraUtama([k("a", ""), k("b", "")])).toBeNull();
  });

  it("tombol ganti kamera berputar di antara kamera belakang", () => {
    const d = [
      k("f", "camera2 1, facing front"),
      k("0", "camera2 0, facing back"),
      k("2", "camera2 2, facing back"),
    ];
    expect(kameraBerikutnya(d, "0")?.deviceId).toBe("2");
    expect(kameraBerikutnya(d, "2")?.deviceId).toBe("0");
    expect(kameraBerikutnya([d[1]], "0")).toBeNull();
  });

  it("zoom hanya ditawarkan bila kamera mendukung", () => {
    expect(pilihanZoom({ min: 1, max: 8 })).toEqual([1, 1.5, 2]);
    expect(pilihanZoom({ min: 1, max: 1 })).toEqual([]);
    expect(pilihanZoom()).toEqual([]);
  });

  it("setiap pesan galat menawarkan jalur manual", () => {
    for (const name of [
      "NotAllowedError",
      "NotFoundError",
      "NotReadableError",
      "TidakAmanError",
      "Lain",
    ]) {
      expect(pesanGalatKamera({ name })).toMatch(/ketik barcode atau pakai tab Favorit/i);
    }
    expect(pesanGalatKamera({ name: "NotAllowedError" })).toContain("Izin kamera ditolak");
  });
});

describe("area pindai", () => {
  it("berada di tengah dan mengikuti bagian yang terlihat (object-cover)", () => {
    const a = hitungArea({ lebar: 720, tinggi: 1280 }, { lebar: 360, tinggi: 240 });
    expect(a.lebar).toBe(Math.round(720 * BINGKAI.lebar));
    expect(a.tinggi).toBe(Math.round(480 * BINGKAI.tinggi));
    expect(a.x * 2 + a.lebar).toBe(720);
    expect(a.y * 2 + a.tinggi).toBe(1280);
    // Jauh lebih kecil daripada seluruh bingkai kamera.
    expect((a.lebar * a.tinggi) / (720 * 1280)).toBeLessThan(0.25);
  });

  it("aman saat video belum punya ukuran", () => {
    expect(hitungArea({ lebar: 0, tinggi: 0 }, { lebar: 1, tinggi: 1 }).lebar).toBe(0);
  });
});

/** Gambar EAN-13 dari nol, untuk menguji pembaca cadangan tanpa kamera. */
function gambarEan13(kode: string, modul = 4, tinggi = 80) {
  const L = [
    "0001101",
    "0011001",
    "0010011",
    "0111101",
    "0100011",
    "0110001",
    "0101111",
    "0111011",
    "0110111",
    "0001011",
  ];
  const balik = (s: string) => [...s].map((c) => (c === "0" ? "1" : "0")).join("");
  const R = L.map(balik);
  const G = R.map((s) => [...s].reverse().join(""));
  const pola = [
    "LLLLLL",
    "LLGLGG",
    "LLGGLG",
    "LLGGGL",
    "LGLLGG",
    "LGGLLG",
    "LGGGLL",
    "LGLGLG",
    "LGLGGL",
    "LGGLGL",
  ];
  const d = [...kode].map(Number);
  const kiri = d
    .slice(1, 7)
    .map((n, i) => (pola[d[0]][i] === "L" ? L : G)[n])
    .join("");
  const kanan = d
    .slice(7)
    .map((n) => R[n])
    .join("");
  const bit = "0".repeat(12) + "101" + kiri + "01010" + kanan + "101" + "0".repeat(12);
  const lebar = bit.length * modul;
  const rgba = new Uint8ClampedArray(lebar * tinggi * 4).fill(255);
  for (let y = 0; y < tinggi; y++)
    for (let x = 0; x < lebar; x++)
      if (bit[Math.floor(x / modul)] === "1")
        rgba.fill(20, (y * lebar + x) * 4, (y * lebar + x) * 4 + 3);
  return { rgba, lebar, tinggi };
}

describe("pembaca cadangan ZXing", () => {
  it("membaca EAN-13 dan mengembalikan null untuk gambar kosong", () => {
    const g = gambarEan13("8991002101234".slice(0, 12) + cekDigit("899100210123"));
    expect(bacaGambar(g.rgba, g.lebar, g.tinggi, false)).toBe(
      "899100210123" + cekDigit("899100210123"),
    );
    expect(bacaGambar(new Uint8ClampedArray(200 * 50 * 4).fill(255), 200, 50, true)).toBeNull();
  });
});

function cekDigit(dua: string): string {
  const jumlah = [...dua].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0);
  return String((10 - (jumlah % 10)) % 10);
}
