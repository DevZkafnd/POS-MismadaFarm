import { mkdirSync } from "node:fs";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { chromium, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { buatVideo, ean13 } from "./videoBarcode";

/**
 * Uji layar untuk umpan balik kasir Desember 2026 (K-01, K-02, T-1, T-2, T-4, T-5, T-6).
 * Mengubah data, jadi hanya boleh dijalankan pada server dengan basis data uji lokal:
 *   $env:E2E_BASE_URL="http://localhost:3100"; $env:E2E_PIN="..."; npm run test:e2e
 */
const PIN = process.env.E2E_PIN ?? "";
const URL_UJI = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const BUKTI = join("docs", "bukti", "iterasi-5");
const cap = String(Date.now()).slice(-9);
const KODE_A = ean13(`899${cap}`);
const KODE_B = ean13(`898${cap}`);
const KODE_BARU = ean13(`897${cap}`);
const A = `Kopi Uji ${cap}`;
const B = `Teh Uji ${cap}`;
const BARU = `Gula Uji ${cap}`;

test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 360, "cukup satu ukuran layar");

const konteks: BrowserContext[] = [];
let pemilik: Page;
let kasir: Page;

/** Konteks sendiri per peran; kamera tiruan memutar `video` bila diberikan. */
async function buka(akun: string, video?: string): Promise<Page> {
  const peramban = await chromium.launch({
    // Chromium ringkas tidak mengenal penolakan izin kamera; pakai yang penuh.
    channel: video ? undefined : "chromium",
    args: video
      ? [
          "--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream",
          `--use-file-for-fake-video-capture=${video}`,
        ]
      : ["--use-fake-device-for-media-stream", "--deny-permission-prompts"],
  });
  const k = await peramban.newContext({
    baseURL: URL_UJI,
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
  });
  k.on("close", () => void peramban.close());
  konteks.push(k);
  const page = await k.newPage();
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(akun, "i") }).first().click();
  for (const angka of PIN) await page.getByRole("button", { name: angka, exact: true }).click();
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/dashboard");
  return page;
}

const foto = (page: Page, nama: string) => page.screenshot({ path: join(BUKTI, `${nama}.png`) });

test.beforeAll(async ({}, info) => {
  const { hostname } = new URL(URL_UJI);
  if (!PIN || !["localhost", "127.0.0.1"].includes(hostname)) {
    throw new Error("Isi E2E_PIN dan jalankan hanya terhadap server di komputer ini.");
  }
  mkdirSync(BUKTI, { recursive: true });
  mkdirSync(info.project.outputDir, { recursive: true });
  const video = join(info.project.outputDir, "barcode.y4m");
  buatVideo(video, [KODE_A, KODE_B]);

  pemilik = await buka("Pemilik");
  for (const [namaBarang, kodeBarcode] of [[A, KODE_A], [B, KODE_B]]) {
    const res = await pemilik.request.post("/api/barang", {
      data: {
        namaBarang, kodeBarcode, idLini: 1, tipe: "barang", satuan: "pcs",
        hargaJualAktif: 5000, hargaBeliTerakhir: 3000, stokAwal: 100,
      },
    });
    expect(res.status()).toBe(201);
  }
  kasir = await buka("Kasir", video);
});
test.afterAll(() => Promise.all(konteks.map((k) => k.close())));

test("U-33 K-01: lima transaksi beruntun, kamera dibuka sekali", async () => {
  await kasir.addInitScript(() => {
    const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const w = window as unknown as { bukaKamera: number };
    w.bukaKamera = 0;
    navigator.mediaDevices.getUserMedia = (c) => {
      w.bukaKamera += 1;
      return asli(c);
    };
  });
  await kasir.goto("/jual?debug=1");
  const kamera = kasir.getByTestId("kamera");
  await expect(kamera).toHaveAttribute("data-siap-ms", /\d+/);

  const waktu: number[] = [];
  for (let i = 0; i < 5; i++) {
    const mulai = Date.now();
    await expect(kasir.getByRole("status").filter({ hasText: /Uji/ }).first()).toBeVisible();
    await expect(kasir.getByRole("button", { name: "Bayar", exact: true })).toBeEnabled();
    if (i === 0) await foto(kasir, "k01-pindai-berhasil");
    await kasir.getByRole("button", { name: "Bayar", exact: true }).click();
    await kasir.getByRole("button", { name: /Uang pas/ }).click();
    await kasir.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(kasir.getByText("Transaksi tersimpan")).toBeVisible();
    await kasir.getByRole("button", { name: "Transaksi Baru" }).click();
    waktu.push(Date.now() - mulai);
  }

  // Pindah jalur lalu kembali tidak membuka kamera lagi.
  await kasir.getByRole("button", { name: "Favorit" }).click();
  await kasir.getByRole("button", { name: /Scan|Pindai/ }).first().click();
  const dibuka = await kasir.evaluate(() => (window as unknown as { bukaKamera: number }).bukaKamera);
  console.log(
    `UKUR kamera siap ${await kamera.getAttribute("data-siap-ms")} ms, dibuka ${dibuka}x, ` +
      `pembaca ${await kamera.getAttribute("data-pembaca")}, per transaksi ${waktu.join("/")} ms`,
  );
  expect(dibuka).toBe(1);
});

test("U-34 K-01: waktu siap dan waktu baca, lalu ganti barang tanpa menutup kamera", async () => {
  // Layar dibuka ulang lima kali; video selalu mulai dengan barcode di depan kamera.
  const kamera = kasir.getByTestId("kamera");
  const siap: number[] = [];
  const baca: number[] = [];
  for (let i = 0; i < 5; i++) {
    await kasir.goto("/jual?debug=1");
    await expect(kamera).toHaveAttribute("data-baca-ms", /\d+/);
    siap.push(Number(await kamera.getAttribute("data-siap-ms")));
    baca.push(Number(await kamera.getAttribute("data-baca-ms")));
  }
  console.log(`UKUR kamera siap ${siap.join("/")} ms; terbaca setelah siap ${baca.join("/")} ms`);
  expect(Math.max(...siap)).toBeLessThan(1500);
  expect([...baca].sort((a, b) => a - b)[2]).toBeLessThan(1000);

  const baris = (nama: string) => kasir.getByRole("listitem").filter({ hasText: nama });
  await expect(baris(A)).toBeVisible();
  await expect(baris(B)).toBeVisible();

  await kasir.getByRole("button", { name: "Matikan kamera" }).click();
  await foto(kasir, "k01-keranjang-pindai");
  await expect(kasir.getByRole("button", { name: "Buka Kamera" })).toBeVisible();
});

test("U-35 K-01: pemindai Bluetooth mengetik tanpa mengetuk kolom, kode asing tidak menambah barang", async () => {
  await kasir.goto("/jual?debug=0");
  await kasir.getByRole("button", { name: "Matikan kamera" }).click();
  await kasir.locator("h1").first().click();
  await kasir.keyboard.type(KODE_A);
  await kasir.keyboard.press("Enter");
  await expect(kasir.getByRole("status").filter({ hasText: A })).toBeVisible();

  await kasir.keyboard.type("1112223334445");
  await kasir.keyboard.press("Enter");
  await expect(kasir.getByRole("status").filter({ hasText: "1112223334445" })).toBeVisible();
  await foto(kasir, "k01-barcode-tidak-dikenal");
  const { barang } = await (await kasir.request.get("/api/barang?q=1112223334445")).json();
  expect(barang).toEqual([]);
});

test("U-36 K-01: izin kamera ditolak tetap bisa berjualan", async () => {
  const lain = await buka("Kasir");
  await lain.goto("/jual");
  await expect(lain.getByTestId("kamera").getByRole("alert")).toContainText(/izin/i);
  await expect(lain.getByTestId("kamera").getByRole("alert")).toContainText("pakai tab Favorit");
  await foto(lain, "k01-izin-ditolak");
  await lain.getByLabel("Kode barcode").fill(KODE_B);
  await lain.getByRole("button", { name: "Cari", exact: true }).click();
  await expect(lain.getByRole("status").filter({ hasText: B })).toBeVisible();
});

test("U-37 K-02/T-2/T-4: Tambah Barang dari Beranda, stok 12 langsung tampil", async () => {
  await pemilik.goto("/dashboard");
  await pemilik.getByRole("link", { name: /Tambah Barang/ }).click();
  await pemilik.getByPlaceholder(/EAN-13/).first().fill(KODE_BARU);
  await pemilik.getByPlaceholder("Beras Premium 5kg").first().fill(BARU);
  await pemilik.locator("#stok-awal").fill("12");
  const harga = pemilik.locator('form input[type="number"], .fixed input[type="number"]');
  await harga.nth(0).fill("15000");
  await harga.nth(1).fill("12000");
  await foto(pemilik, "k02-form-tambah-barang");
  await pemilik.getByRole("button", { name: /^Simpan/ }).click();
  await expect(pemilik.getByRole("status")).toContainText(`${BARU} tersimpan dengan stok 12 pcs`);
  await pemilik.getByRole("searchbox").first().fill(BARU);
  const baris = pemilik.getByRole("row").filter({ hasText: BARU });
  await expect(baris).toContainText("12 pcs");
  await foto(pemilik, "k02-stok-12");

  await baris.getByRole("button", { name: "Ubah Barang" }).click();
  await expect(pemilik.getByText("Stok sekarang:")).toContainText("12 pcs");
  await expect(pemilik.getByRole("button", { name: /Pindai/ })).toBeVisible();
  await foto(pemilik, "t2-ubah-barang");
});

test("U-38 T-1/T-5: kasir mencatat penerimaan 5, stok 17", async () => {
  await kasir.goto(`/penerimaan?cari=${encodeURIComponent(BARU)}`);
  await kasir.getByRole("button", { name: new RegExp(BARU) }).click();
  await kasir.getByLabel("Jumlah").fill("5");
  const simpan = kasir.getByRole("button", { name: /^Simpan Penerimaan/ });
  await simpan.click();
  await expect(kasir.getByText(`Isi harga beli ${BARU}`)).toBeVisible();
  await kasir.getByLabel(/Harga beli per/).fill("12000");
  await simpan.click();
  await expect(kasir.getByText(`${BARU} +5 pcs`)).toBeVisible();
  await foto(kasir, "t5-penerimaan-kasir");
  const { barang } = await (await kasir.request.get(`/api/barang?q=${KODE_BARU}`)).json();
  expect(barang[0].stokTotal).toBe(17);
});

test("U-39 T-1: layar penerimaan, hitung stok, retur tidak runtuh saat server galat", async () => {
  const k = await pemilik.context().browser()!.newContext({
    baseURL: URL_UJI,
    serviceWorkers: "block",
    storageState: await pemilik.context().storageState(),
    viewport: { width: 360, height: 740 },
  });
  const page = await k.newPage();
  await page.route("**/api/barang?**", (r) =>
    r.fulfill({ status: 500, json: { error: "x", pesan: "Terjadi kesalahan di server." } }),
  );
  for (const jalur of ["/penerimaan?cari=kopi", "/opname", "/retur"]) {
    await page.goto(jalur);
    if (!jalur.includes("cari")) await page.getByPlaceholder(/Cari barang/).first().fill("kopi");
    await expect(page.getByRole("alert").filter({ hasText: "server" }).first()).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();
  }
  await page.goto("/penerimaan?cari=kopi");
  await expect(page.getByRole("alert").filter({ hasText: "server" }).first()).toBeVisible();
  await page.screenshot({ path: join(BUKTI, "t1-galat-tertangani.png") });
  await k.close();
});

test("U-40 K-02: hitung stok memberi tahu bahwa stok belum berubah sampai disetujui", async () => {
  await pemilik.goto("/opname");
  await pemilik.getByPlaceholder(/Cari barang/).first().fill(BARU);
  await pemilik.getByRole("button", { name: new RegExp(BARU) }).click();
  await pemilik.locator('input[type="number"]').first().fill("16");
  await pemilik.getByPlaceholder(/susut/).first().fill("satu rusak");
  await pemilik.getByRole("button", { name: /^Simpan/ }).click();
  await expect(pemilik.getByText(/stok BELUM berubah/)).toBeVisible();
  await foto(pemilik, "k02-opname-menunggu");
  await pemilik.locator(".fixed").getByRole("button", { name: /Setujui/ }).click();
  await expect(pemilik.getByText(/Stok sudah berubah/)).toBeVisible();
  const { barang } = await (await pemilik.request.get(`/api/barang?q=${KODE_BARU}`)).json();
  expect(barang[0].stokTotal).toBe(16);
});

test("U-41 T-6: kasir mencatat cicilan lalu pelunasan kasbon", async () => {
  const nama = `Pelanggan ${cap}`;
  const { pelanggan } = await (await kasir.request.post("/api/pelanggan", { data: { nama } })).json();
  const { barang } = await (await kasir.request.get(`/api/barang?q=${KODE_A}`)).json();
  const jual = await kasir.request.post("/api/penjualan", {
    data: {
      idTransaksi: crypto.randomUUID(), metode: "kasbon",
      idPelanggan: pelanggan.idPelanggan, jatuhTempo: "2027-01-31",
      items: [{ idBarang: barang[0].idBarang, namaItem: A, jumlah: 2, hargaSatuan: 5000, jalurInput: "scan" }],
    },
  });
  expect(jual.ok()).toBe(true);
  await kasir.goto("/kasbon");
  const bayar = async (jumlah: string) => {
    await kasir.locator("li, tr").filter({ hasText: nama }).last().getByRole("button", { name: "Catat Bayar" }).click();
    await kasir.getByLabel("Jumlah dibayar (Rp)").fill(jumlah);
    await kasir.locator(".fixed").getByRole("button", { name: /^Simpan/ }).click();
  };
  await bayar("4000");
  await expect(kasir.getByRole("status")).toContainText(/Sisa Rp\s?6\.000/);
  await foto(kasir, "t6-cicilan-kasbon");
  await bayar("6000");
  await expect(kasir.getByRole("status")).toContainText("Kasbon lunas");
});

test("U-42 T-7: ekspor laporan ke Excel tetap menghasilkan berkas yang bisa dibuka", async () => {
  await pemilik.goto("/laporan");
  const tombol = pemilik.getByRole("button", { name: "Ekspor Excel" });
  await expect(tombol).toBeEnabled();
  const [unduhan] = await Promise.all([pemilik.waitForEvent("download"), tombol.click()]);
  expect(unduhan.suggestedFilename()).toMatch(/\.xlsx$/);
  const buku = new ExcelJS.Workbook();
  await buku.xlsx.readFile(await unduhan.path());
  expect(buku.worksheets.length).toBeGreaterThan(0);
  expect(buku.worksheets[0].rowCount).toBeGreaterThan(1);
});
