import { closeSync, openSync, writeSync } from "node:fs";

/**
 * Membuat video Y4M berisi barcode EAN-13 untuk kamera tiruan Chromium.
 * Tiap kode tampil 2 detik, diselingi 2 detik kosong (barang diganti), berulang.
 */
const LEBAR = 1280;
const TINGGI = 720;
const FPS = 10;

const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const PARITAS = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
const balik = (s: string) => [...s].reverse().join("");
const komplemen = (s: string) => [...s].map((c) => (c === "1" ? "0" : "1")).join("");

/** Lengkapi 12 angka dengan angka pemeriksa EAN-13. */
export function ean13(dua_belas: string): string {
  const jumlah = [...dua_belas].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0);
  return dua_belas + String((10 - (jumlah % 10)) % 10);
}

function modul(kode: string): string {
  const d = [...kode].map(Number);
  const kiri = d
    .slice(1, 7)
    .map((n, i) => (PARITAS[d[0]][i] === "L" ? L[n] : balik(komplemen(L[n]))));
  const kanan = d.slice(7).map((n) => komplemen(L[n]));
  return `101${kiri.join("")}01010${kanan.join("")}101`;
}

function bingkai(kode: string | null): Buffer {
  const y = Buffer.alloc(LEBAR * TINGGI, 170);
  if (kode) {
    const garis = modul(kode);
    const px = 4;
    const x0 = Math.round((LEBAR - garis.length * px) / 2);
    for (let b = 250; b < 470; b++) {
      y.fill(235, b * LEBAR + x0 - 48, b * LEBAR + x0 + garis.length * px + 48);
      for (let m = 0; m < garis.length; m++) {
        if (garis[m] === "1") y.fill(20, b * LEBAR + x0 + m * px, b * LEBAR + x0 + (m + 1) * px);
      }
    }
  }
  return Buffer.concat([Buffer.from("FRAME\n"), y, Buffer.alloc((LEBAR * TINGGI) / 2, 128)]);
}

export function buatVideo(berkas: string, kode: string[]): void {
  const f = openSync(berkas, "w");
  writeSync(f, `YUV4MPEG2 W${LEBAR} H${TINGGI} F${FPS}:1 Ip A1:1 C420mpeg2\n`);
  const kosong = bingkai(null);
  for (const k of kode) {
    const isi = bingkai(k);
    for (let i = 0; i < FPS * 2; i++) writeSync(f, isi);
    for (let i = 0; i < FPS * 2; i++) writeSync(f, kosong);
  }
  closeSync(f);
}
