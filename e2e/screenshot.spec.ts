import { test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Tangkapan bukti (Fase 3d & Fase 4). Mengambil layar nyata dari aplikasi.
 *
 * PIN dibaca dari variabel lingkungan `E2E_PIN` (tidak disimpan di repo).
 * Prefiks nama berkas diambil dari `E2E_PREFIX` (bawaan "sesudah"), sehingga
 * skrip yang sama dapat dipakai untuk merekam kondisi sebelum/sesudah.
 */
const PIN = process.env.E2E_PIN;
const PREFIKS = process.env.E2E_PREFIX ?? "sesudah";
const DIR = join(process.cwd(), "docs", "usability", "screenshots");

type Ukuran = { proyek: string };

function berkas(ukuran: Ukuran, nama: string): string {
  return join(DIR, `${PREFIKS}-${ukuran.proyek}-${nama}.png`);
}

async function masuk(page: Page, namaAkun: string): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(namaAkun, "i") }).first().click();
  for (const angka of PIN!.split("")) {
    await page.getByRole("button", { name: angka, exact: true }).click();
  }
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/dashboard");
}

test.beforeAll(() => {
  if (!PIN) throw new Error("E2E_PIN belum diatur. Contoh: $env:E2E_PIN=\"123456\"");
  mkdirSync(DIR, { recursive: true });
});

test("kasir: dasbor, jual, cek stok, kasbon, tutup toko", async ({ page }, testInfo) => {
  const ukuran: Ukuran = { proyek: testInfo.project.name };
  await masuk(page, "Kasir");

  // Judul halaman (h1) berbeda antara kondisi sebelum/sesudah, jadi tunggu h1 umum saja.
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "dasbor-kasir"), fullPage: true });

  // Alur jual: tab "Harga Manual" → tambah item → dialog Pembayaran (bukti tombol "Uang pas").
  await page.goto("/jual");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "jual-kosong"), fullPage: true });

  await page.getByRole("button", { name: "Harga Manual" }).click();
  await page.locator('input[placeholder="mis. Plastik bening 1 kg"]').fill("Contoh uji");
  await page.locator('section input[type="number"]').first().fill("5000");
  await page.getByRole("button", { name: "Tambah ke Keranjang" }).click();
  await page.getByRole("button", { name: "Bayar" }).click();
  await page.getByRole("heading", { name: "Pembayaran" }).waitFor();
  await page.screenshot({ path: berkas(ukuran, "jual-dialog-bayar") });
  await page.getByRole("button", { name: "Batal" }).click();

  await page.goto("/barang");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "cek-stok"), fullPage: true });

  await page.goto("/kasbon");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "kasbon"), fullPage: true });

  await page.goto("/rekap");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "rekap"), fullPage: true });
});

test("pemilik: dasbor & menu lengkap per tahap", async ({ page }, testInfo) => {
  const ukuran: Ukuran = { proyek: testInfo.project.name };
  await masuk(page, "Pemilik");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "dasbor-pemilik"), fullPage: true });

  await page.goto("/opname");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "hitung-stok"), fullPage: true });

  // Kelola Pengguna (UC17) — layar khusus Pemilik.
  await page.goto("/pengguna");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "kelola-pengguna"), fullPage: true });
});

test("pemilik: riwayat transaksi & pembatalan", async ({ page }, testInfo) => {
  const ukuran: Ukuran = { proyek: testInfo.project.name };
  await masuk(page, "Pemilik");

  // Riwayat transaksi (F03 / FR-03, BR-13 / FR-17) — pembatalan khusus Pemilik.
  await page.goto("/transaksi");
  await page.locator("h1").first().waitFor();
  await page.screenshot({ path: berkas(ukuran, "riwayat-transaksi"), fullPage: true });
});
