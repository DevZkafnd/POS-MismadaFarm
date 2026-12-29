import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Uji layar U-55 s.d. U-60 untuk temuan aplikasi live 29 Desember 2026 (D-01 s.d. D-12).
 * Syarat menjalankan sama dengan umpan-balik.spec.ts: hanya server dan basis data lokal.
 */
const PIN = process.env.E2E_PIN ?? "";
const URL_UJI = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const BUKTI = join("docs", "bukti", "iterasi-5");
const cap = String(Date.now()).slice(-9);
const FAVORIT = `Beras Favorit ${cap}`;
const JASA = `Sewa Hari ${cap}`;

test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 360, "cukup satu ukuran layar");

let pemilik: Page;
let kasir: Page;

async function buka(browser: Browser, akun: string): Promise<Page> {
  const k = await browser.newContext({
    baseURL: URL_UJI,
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
  });
  const page = await k.newPage();
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(akun, "i") }).first().click();
  for (const angka of PIN) await page.getByRole("button", { name: angka, exact: true }).click();
  await page.getByRole("button", { name: "Masuk" }).click();
  await page.waitForURL("**/dashboard");
  return page;
}
const foto = (page: Page, nama: string) => page.screenshot({ path: join(BUKTI, `${nama}.png`) });
const barangBaru = async (data: object) => {
  const res = await pemilik.request.post("/api/barang", {
    data: {
      idLini: 1, tipe: "barang", satuan: "pcs", hargaJualAktif: 5000, hargaBeliTerakhir: 3000, ...data,
    },
  });
  expect(res.status()).toBe(201);
};

test.beforeAll(async ({ browser }) => {
  if (!PIN || !["localhost", "127.0.0.1"].includes(new URL(URL_UJI).hostname)) {
    throw new Error("Isi E2E_PIN dan jalankan hanya terhadap server di komputer ini.");
  }
  mkdirSync(BUKTI, { recursive: true });
  pemilik = await buka(browser, "Pemilik");
  kasir = await buka(browser, "Kasir");
  await barangBaru({ namaBarang: FAVORIT, stokAwal: 50, stokMinimum: 60 });
  await barangBaru({ namaBarang: JASA, tipe: "jasa", satuan: "hari", hargaBeliTerakhir: 0 });
});

test("U-55 D-02: Pemilik menandai favorit lewat Ubah Barang", async () => {
  await pemilik.goto("/barang");
  await pemilik.getByRole("searchbox").first().fill(FAVORIT);
  const baris = pemilik.getByRole("row").filter({ hasText: FAVORIT });
  await baris.getByRole("button", { name: "Ubah Barang" }).click();
  await pemilik.getByLabel(/Favorit/).check();
  await foto(pemilik, "d02-tandai-favorit");
  await pemilik.getByRole("button", { name: /^Simpan/ }).click();
  await expect(baris.getByText("Favorit", { exact: true })).toBeVisible();
});

test("U-56 D-01/D-02: Pemilik menjual dari Beranda lewat tombol Favorit, tercatat atas nama Pemilik", async () => {
  await pemilik.goto("/dashboard");
  await foto(pemilik, "d01-dasbor-pemilik");
  await pemilik.getByRole("main").getByRole("link", { name: /Jual Barang/ }).first().click();
  await pemilik.getByRole("button", { name: "Favorit", exact: true }).click();
  const tombol = pemilik.getByRole("region", { name: "Favorit", exact: true }).getByRole("button", { name: new RegExp(FAVORIT) });
  await expect(tombol).toContainText("Stok 50 pcs");
  await expect(tombol).toContainText(/Rp\s?5\.000/);
  const kotak = (await tombol.boundingBox())!;
  // 10 mm = 63 px CSS pada layar ponsel (160 px per inci).
  expect(Math.min(kotak.width, kotak.height)).toBeGreaterThanOrEqual(63);
  await foto(pemilik, "d02-tab-favorit");
  await tombol.click();
  await tombol.click();
  await expect(pemilik.getByText(/Rp\s?10\.000/).first()).toBeVisible();
  await pemilik.getByRole("button", { name: "Bayar", exact: true }).click();
  await pemilik.getByRole("button", { name: /Uang pas/ }).click();
  await pemilik.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(pemilik.getByText("Transaksi tersimpan")).toBeVisible();
  const { transaksi } = await (await pemilik.request.get("/api/transaksi")).json();
  const { pengguna } = await (await pemilik.request.get("/api/auth/me")).json();
  expect(transaksi[0].namaKasir).toBe(pengguna.nama);
});

test("U-57 D-05/D-06/D-10: harga kosong ditolak, janggal diperingatkan, badge Jasa terpisah", async () => {
  await pemilik.goto("/barang?tambah=1");
  if (!(await pemilik.locator("#harga-jual").isVisible())) {
    await pemilik.getByRole("button", { name: /Tambah Barang/ }).first().click();
  }
  await pemilik.getByPlaceholder("Beras Premium 5kg").first().fill(`Tanpa Harga ${cap}`);
  const simpan = pemilik.getByRole("button", { name: /^Simpan/ });
  await pemilik.locator("#harga-jual").fill("0");
  await pemilik.locator("#harga-beli").fill("1000");
  await simpan.click();
  await expect(pemilik.getByText("Harga jual wajib diisi, tidak boleh Rp 0.")).toBeVisible();
  await pemilik.locator("#harga-jual").fill("5000");
  await pemilik.locator("#harga-beli").fill("0");
  await simpan.click();
  await expect(pemilik.getByText("Harga beli wajib diisi, supaya laba bisa dihitung.")).toBeVisible();
  await pemilik.locator("#harga-beli").fill("6000");
  await expect(pemilik.getByText(/jadi rugi setiap terjual/)).toBeVisible();
  await foto(pemilik, "d05-peringatan-harga");

  await pemilik.goto("/barang");
  await pemilik.getByRole("searchbox").first().fill(JASA);
  const baris = pemilik.getByRole("row").filter({ hasText: JASA });
  await expect(baris.getByText("Jasa", { exact: true })).toBeVisible();
  expect(await baris.innerText()).toMatch(new RegExp(`${JASA}\\s+Jasa`));
  await pemilik.getByRole("searchbox").first().fill("");
  await pemilik.getByRole("button", { name: "Harga beli kosong" }).click();
  await expect(pemilik.getByRole("button", { name: "Harga beli kosong" })).toHaveAttribute("aria-pressed", "true");
  await expect(pemilik.getByRole("row").filter({ hasText: JASA })).toHaveCount(0);
  await foto(pemilik, "d05-saring-harga-beli");
  await kasir.goto("/barang");
  await expect(kasir.locator("h1").first()).toBeVisible();
  await expect(kasir.getByRole("button", { name: "Harga beli kosong" })).toHaveCount(0);
});

test("U-58 D-04/D-09: jumlah tanpa desimal, lini Umum hanya di form pengeluaran", async () => {
  await pemilik.goto("/notifikasi");
  await expect(pemilik.getByText(FAVORIT)).toBeVisible();
  await expect(pemilik.getByRole("listitem").filter({ hasText: FAVORIT }).getByText("sisa 48 / min 60 pcs")).toBeVisible();
  expect(await pemilik.getByRole("main").innerText()).not.toMatch(/\d\.000 (pcs|kg|sak)/);
  await foto(pemilik, "d04-notifikasi");
  await pemilik.goto("/belanja");
  await expect(pemilik.getByRole("listitem").filter({ hasText: FAVORIT }).getByText("stok 48 / min 60 pcs")).toBeVisible();

  await kasir.goto("/keuangan");
  await expect(kasir.getByLabel("Lini usaha").locator("option", { hasText: "Umum" })).toHaveCount(1);
  await kasir.goto("/jual");
  await kasir.getByRole("button", { name: "Harga Manual" }).click();
  await expect(kasir.locator("option", { hasText: "Kelontong" })).toHaveCount(1);
  await expect(kasir.locator("option", { hasText: "Umum" })).toHaveCount(0);
});

test("U-59 D-08: rekap berselisih tidak bisa dikunci tanpa keterangan", async () => {
  await kasir.goto("/rekap");
  await expect(kasir.getByText("Keterangan selisih (wajib bila ada selisih)")).toBeVisible();
  const angka = kasir.getByRole("main").locator('input[type="number"]');
  await angka.nth(0).fill("100000");
  await angka.nth(1).fill("1");
  await kasir.getByRole("button", { name: "Simpan & Kunci" }).click();
  await expect(kasir.getByText("Ada selisih. Isi keterangannya dulu sebelum dikunci.")).toBeVisible();
  await foto(kasir, "d08-selisih-wajib-keterangan");
  await kasir.getByLabel(/Keterangan selisih/).fill("uji");
  await kasir.getByRole("button", { name: "Simpan & Kunci" }).click();
  await expect(kasir.getByText("Ada selisih. Isi keterangannya dulu sebelum dikunci.")).toHaveCount(0);
  // Sengaja berhenti di dialog konfirmasi: rekap terkunci tidak bisa dibuka lagi.
});

test("U-71 Cek Stok menampilkan semua barang walau lebih dari 200", async () => {
  const jumlah = async () =>
    (await (await pemilik.request.get("/api/barang?limit=1")).json()).total as number;
  for (let ada = await jumlah(), n = 0; ada <= 205; ada++, n++) await barangBaru({ namaBarang: `Isi ${cap}-${n}` });
  const total = await jumlah();
  expect(total).toBeGreaterThan(200);
  await pemilik.goto("/barang");
  await expect(pemilik.getByText(`${total} barang ditemukan`)).toBeVisible();
  await expect(pemilik.locator("tbody tr")).toHaveCount(total);
  await foto(pemilik, "cek-stok-semua-barang");
});

test("U-65 FR-09/FR-16/D-06: batas retur, hutang jatuh tempo, dan harga jual Rp 0 di layar", async () => {
  const nama = `Retur Uji ${cap}`;
  await barangBaru({ namaBarang: nama, stokAwal: 10 });
  const { barang } = await (await pemilik.request.get(`/api/barang?q=${encodeURIComponent(nama)}`)).json();
  const idBarang = barang[0].idBarang;
  const jual = await pemilik.request.post("/api/penjualan", {
    data: {
      idTransaksi: crypto.randomUUID(), metode: "tunai",
      items: [{ idBarang, namaItem: nama, jumlah: 2, hargaSatuan: 5000, jalurInput: "katalog" }],
    },
  });
  expect(jual.ok()).toBe(true);
  await kasir.goto("/retur");
  await kasir.getByPlaceholder(/Cari barang/).fill(nama);
  await kasir.getByRole("button", { name: new RegExp(nama) }).click();
  await expect(kasir.getByText("Bisa diretur paling banyak 2 pcs.")).toBeVisible();
  await kasir.getByLabel("Jumlah").fill("3");
  await kasir.getByPlaceholder(/barang rusak/).fill("rusak");
  await kasir.getByRole("button", { name: "Simpan Retur" }).click();
  await expect(kasir.getByText("Paling banyak 2 pcs yang bisa diretur.")).toBeVisible();
  await foto(kasir, "fr09-batas-retur");
  await kasir.getByLabel("Jumlah").fill("2");
  await kasir.getByRole("button", { name: "Simpan Retur" }).click();
  await expect(kasir.getByRole("status")).toContainText("Retur tersimpan");

  const pemasok = `Pemasok Tempo ${cap}`;
  const p = await (await pemilik.request.post("/api/pemasok", { data: { nama: pemasok } })).json();
  const terima = await pemilik.request.post("/api/penerimaan", {
    data: {
      idPemasok: p.pemasok.idPemasok, jenis: "kredit", jatuhTempo: "2026-01-02",
      items: [{ idBarang, jumlah: 1, hargaBeli: 3000 }],
    },
  });
  expect(terima.ok()).toBe(true);
  await pemilik.goto("/notifikasi");
  await expect(pemilik.getByRole("heading", { name: /Hutang Pemasok Jatuh Tempo/ })).toBeVisible();
  await expect(pemilik.getByRole("listitem").filter({ hasText: pemasok })).toContainText("lewat jatuh tempo 2026-01-02");
  await pemilik.getByRole("heading", { name: /Hutang Pemasok/ }).scrollIntoViewIfNeeded();
  await foto(pemilik, "fr16-hutang-jatuh-tempo");
  await kasir.goto("/notifikasi");
  await expect(kasir.getByRole("heading", { name: "Notifikasi" })).toBeVisible();
  await expect(kasir.getByText(/Hutang Pemasok Jatuh Tempo/)).toHaveCount(0);

  // Harga jual Rp 0 hanya ada di data lama, jadi balasannya ditiru.
  // Service worker dimatikan karena permintaannya tidak lewat pencegat Playwright.
  const k = await kasir.context().browser()!.newContext({
    baseURL: URL_UJI,
    serviceWorkers: "block",
    storageState: await kasir.context().storageState(),
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
  });
  const layar = await k.newPage();
  await layar.route("**/api/barang?**", async (r) => {
    const res = await r.fetch();
    const isi = await res.json();
    for (const b of isi.barang) b.hargaJualAktif = 0;
    await r.fulfill({ response: res, json: isi });
  });
  await layar.goto(`/penerimaan?cari=${encodeURIComponent(nama)}`);
  await layar.getByRole("button", { name: new RegExp(nama) }).click();
  await expect(layar.getByText(/Harga jual barang ini masih Rp 0/)).toBeVisible();
  await layar.getByText(/Harga jual barang ini masih Rp 0/).scrollIntoViewIfNeeded();
  await foto(layar, "d06-penerimaan-harga-jual-0");
  await k.close();
});

test("U-60 D-12: tanpa sinyal, Jual tetap terbuka dan penjualan masuk antrean", async () => {
  await kasir.goto("/jual");
  await kasir.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await kasir.reload();
  await kasir.getByRole("button", { name: "Favorit", exact: true }).click();
  const tombol = kasir.getByRole("region", { name: "Favorit", exact: true }).getByRole("button", { name: new RegExp(FAVORIT) });
  await expect(tombol).toBeVisible();

  await kasir.goto("/dashboard");
  await expect(kasir.getByText("Aksi cepat")).toBeVisible();

  await kasir.context().setOffline(true);
  try {
    // Seperti membuka dari ikon: mulai di Beranda, lalu ke Jual.
    await kasir.reload();
    await kasir.getByRole("main").getByRole("link", { name: /Jual Barang/ }).first().click();
    await expect(kasir).toHaveURL(/\/jual/);
    await kasir.getByRole("button", { name: "Favorit", exact: true }).click();
    await tombol.click();
    await foto(kasir, "d12-jual-luring");
    await kasir.getByRole("button", { name: "Bayar", exact: true }).click();
    await kasir.getByRole("button", { name: /Uang pas/ }).click();
    await kasir.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(kasir.getByText(/antre|sinkron|belum terkirim/i).first()).toBeVisible();
  } finally {
    await kasir.context().setOffline(false);
  }
  await expect
    .poll(async () => {
      const { barang } = await (await kasir.request.get(`/api/barang?q=${encodeURIComponent(FAVORIT)}`)).json();
      return barang[0].stokTotal;
    }, { timeout: 30_000 })
    .toBe(47);
  await kasir.getByRole("button", { name: "Transaksi Baru" }).click();
  // Setelah keluar, identitas tidak tertinggal di HP.
  await kasir.getByRole("button", { name: "Keluar" }).first().click();
  await kasir.waitForURL("**/login");
  expect(await kasir.evaluate(() => localStorage.getItem("mismada-pengguna-terakhir"))).toBeNull();
});
