# 02 — Laporan Uji Fitur (Fase 2)

Tanggal: **2026-12-13** · Branch kerja: `usability-and-verification` · Aplikasi: POS Mismada Farm
Lingkungan uji: **basis data uji terisolasi** `mismada_farm_testing` (`postgresql://postgres@localhost:5432`),
data hasil `npm run seed` (**121 barang**, 5 lini, 3 akun PIN `123456`). Data produksi tidak disentuh.

Matriks rinci per skenario: [02-matriks-uji.csv](file:///d:/projekan/POS%20mismada%20farm/docs/testing/02-matriks-uji.csv)
· Inventaris fitur: [01-inventaris-fitur.csv](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-inventaris-fitur.csv)
· Temuan aneh: [01-daftar-fitur-aneh.md](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-daftar-fitur-aneh.md)

> **Cara membaca bukti.** Kolom `bukti` pada CSV memuat **kutipan respons nyata** dari server saat pengujian
> (bukan sekadar tautan berkas), sehingga setiap status "lulus" dapat diperiksa langsung. Seluruh skenario
> dijalankan lewat HTTP ke server aplikasi yang benar-benar hidup, bukan simulasi.

---

## 1. Ringkasan angka

| Jenis pengujian | Jumlah | Lulus | Gagal | Tidak dapat diuji | Persentase lulus |
|---|---:|---:|---:|---:|---:|
| Skenario HTTP end-to-end (server + DB uji) | 71 | **71** | 0 | 0 | **100%** |
| Uji otomatis unit/domain (Vitest, 17 berkas) | 78 | **78** | 0 | 0 | **100%** |
| **Total** | **149** | **149** | 0 | 0 | **100%** |

Pemeriksaan mutu kode (setelah perbaikan):

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Tipe | `npx tsc --noEmit` | **Bersih** (exit 0) |
| Lint | `npm run lint` | **Bersih** (exit 0) |
| Uji otomatis | `npm test` | **78 lulus / 78** dari **17 berkas**, 0 gagal |
| Build produksi | `npm run build` | **Sukses** (exit 0), **42 rute** (25 endpoint API + 16 halaman + favicon) |
| Audit dependency | `npm audit` | **12 kerentanan** (10 moderate, 2 high) → = **BUG-04**, sebagian diperbaiki (lihat §5) |

**Semua fitur inti (F01–F20 yang dikerjakan, FR-01…FR-19) berfungsi** pada jalur normal, input salah/kosong,
kasus batas, dan hak akses per peran. Tidak ada skenario gagal.

---

## 2. Metode & cakupan

Pengujian menggabungkan tiga lapis, sesuai Fase 2:

1. **Uji otomatis domain (Vitest)** — fungsi murni: barcode, stok/FEFO, kas, laporan, retur, opname, titip,
   saldo, ekspor (PDF/Excel/CSV), autentikasi, validasi Zod.
2. **Uji HTTP end-to-end terpandu** — 71 skenario mengirim permintaan nyata ke Route Handler aplikasi
   (login 3 peran → cookie sesi → aksi per peran), mencakup jalur normal, validasi, batas, dan hak akses.
3. **Uji HTTP negatif/keamanan** — akses tanpa sesi (401), lintas peran (403), injeksi & XSS, penghapusan riwayat.

### Peta 71 skenario per area

| Area | ID uji | Jumlah | Status |
|---|---|---:|---|
| Login & sesi | L1–L8 | 8 | lulus semua |
| Hak akses / RBAC lintas peran | RB1–RB18 | 18 | lulus semua |
| Data master barang (100+ item, tambah, barcode, validasi) | B1–B5 | 5 | lulus semua |
| Penjualan (tunai, manual, desimal, idempotensi) | P1–P6 | 6 | lulus semua |
| Pelanggan & kasbon (pelunasan sebagian/penuh, batas) | K0–K4 | 5 | lulus semua |
| Penerimaan & hutang pemasok (tunai/kredit/titipan) | T0–T6 | 7 | lulus semua |
| Retur (harga asal, tanpa sumber ditolak) | RT1–RT4 | 4 | lulus semua |
| Stok opname (selisih wajib alasan, persetujuan) | O1–O4 | 4 | lulus semua |
| Notifikasi (stok menipis/kedaluwarsa/kasbon) | N1 | 1 | lulus |
| Penutupan harian & rekap (kunci bila selisih) | RK1–RK5 | 5 | lulus semua |
| Laporan laba-rugi & margin per barang | LP1–LP2 | 2 | lulus semua |
| Riwayat aktivitas (akun+waktu, tanpa hapus) | LG1–LG2 | 2 | lulus semua |
| Riwayat harga (append-only, transaksi lama tetap) | HG1 | 1 | lulus |
| Kesehatan sistem & keamanan dasar | H1, S1–S2 | 3 | lulus semua |
| **Total** | | **71** | **71 lulus / 0 gagal** |

### Kesesuaian dengan matriks hak akses (Fase 2 butir 1)

Diuji lewat API dengan peran berbeda. Semua **sesuai Tabel 4.10** dan
[docs/konfigurasi.md](file:///d:/projekan/POS%20mismada%20farm/docs/konfigurasi.md) (kasir tidak dapat
membuka Penerimaan, Keuangan, Laporan):

- **Kasir ditolak (403):** laporan, tambah pemasok, tambah barang, opname (lihat/catat/setujui), penerimaan,
  pengeluaran, hutang, ubah harga, riwayat aktivitas, retur pemasok.
- **Pemilik ditolak (403):** ubah harga (hanya Penerus Usaha).
- **Diizinkan sesuai peran (200/201):** Penerus Usaha ubah harga; Pemilik tambah barang/pemasok/penerimaan.
- **Tanpa sesi (401):** penjualan, cari barang, notifikasi.

Lapisan UI juga menyembunyikan menu: [layout.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/layout.tsx#L23-L63)
menyaring menu per peran (mis. `/opname` hanya `pemilik` + `penerus_usaha`; `/log` hanya `pemilik`).

---

## 3. Fitur inti: lulus atau tidak

| FR | Fitur | Bukti uji | Status |
|---|---|---|---|
| FR-01 | Login, sesi, hak akses | L1–L8, RB1–RB18 | **Lulus** |
| FR-02 | Data master barang (tambah, validasi, 100+ item) | B1–B5, RB4 | **Lulus** |
| FR-03 | Penjualan (barcode/manual, desimal) | P1, P2, P5, P6 | **Lulus** |
| FR-04 | Ubah harga & riwayat (append-only) | RB10, RB12, RB13, HG1 | **Lulus** |
| FR-05 | Pemotongan stok saat jual (FEFO/BR-03) | P1 | **Lulus** |
| FR-06 | Penerimaan barang (tunai/kredit/titipan) | RB3, RB7, T0–T4 | **Lulus** |
| FR-07 | Kasbon & pelunasan (BR-05) | K0–K4, P3 | **Lulus** |
| FR-08 | Notifikasi stok menipis/kedaluwarsa/kasbon (BR-04) | N1 | **Lulus** |
| FR-09 | Retur (harga asal, BR-06) | RT1–RT4, RB15 | **Lulus** |
| FR-10 | Titip jual (BR-07) | T3 | **Lulus** |
| FR-11 | Stok opname + persetujuan (BR-08) | O1–O4, RB5, RB6, RB14 | **Lulus** |
| FR-12 | Pengeluaran | RB8 | **Lulus** |
| FR-13 | Penutupan harian & rekap (BR-09) | RK1–RK5 | **Lulus** |
| FR-14 | Laporan laba-rugi per lini & margin (BR-10) | RB1, RB2, LP1, LP2 | **Lulus** |
| FR-15 | Ekspor CSV/Excel/PDF | `ekspor.test.ts` (9 tes) | **Lulus** |
| FR-16 | Hutang pemasok | RB9, T5, T6 | **Lulus** |
| FR-17 | Riwayat aktivitas (tanpa hapus, BR-13) | RB11, LG1, LG2 | **Lulus** |
| FR-18 | Idempotensi klik-ganda (UUID) | P4 | **Lulus** |

---

## 4. Perbaikan yang dikerjakan di Fase 2

### Y1 — celah hak akses `POST /api/barang` (prioritas **TINGGI**) → **DIPERBAIKI**

- **Masalah:** endpoint hanya memakai `butuhSesi()`, sehingga **kasir lolos** menambah barang lewat API
  (respons 400 validasi, bukan 403) — melanggar matriks hak akses meski tombolnya tersembunyi di UI.
- **Perbaikan:** [route.ts](file:///d:/projekan/POS%20mismada%20farm/src/app/api/barang/route.ts) —
  `POST` kini memanggil `requireRole([PERAN.PEMILIK, PERAN.PENERUS_USAHA])`. `GET` tetap `butuhSesi()`
  (semua peran boleh mencari; harga beli tetap disembunyikan dari kasir).
- **Tes regresi:** [route.test.ts](file:///d:/projekan/POS%20mismada%20farm/src/app/api/barang/route.test.ts)
  (2 tes) memastikan `POST` menegakkan `requireRole` dan menolak kasir dengan **403**.
- **Bukti ulang:** skenario **RB4** (kasir `POST /api/barang`) kini **403** `akses_ditolak` → lulus.

File yang dibuat/diubah pada Fase 2:

| File | Perubahan |
|---|---|
| `src/app/api/barang/route.ts` | `POST` memakai `requireRole([pemilik, penerus_usaha])` (perbaikan Y1) |
| `src/app/api/barang/route.test.ts` | **baru** — uji regresi Y1 (2 tes) |
| `docs/testing/02-matriks-uji.csv` | **baru** — matriks 71 skenario |
| `docs/testing/02-laporan-uji-fitur.md` | **baru** — laporan ini |

Tidak ada aturan bisnis yang diubah dan tidak ada fitur dihapus.

---

## 5. Daftar bug & prioritas

Kategori prioritas mengikuti Arahan: **Tinggi** = menghambat transaksi inti, data salah/hilang, atau
melanggar hak akses; **Rendah** = kenyamanan/tampilan.

| Kode | Temuan | Prioritas | Status Fase 2 | Tindak lanjut |
|---|---|---|---|---|
| **Y1** | `POST /api/barang` hanya `butuhSesi()` → kasir bisa menambah barang (pelanggaran hak akses) | **Tinggi** | **Diperbaiki** + tes regresi | Selesai |
| **BUG-01** | Pemindaian barcode pada **kemasan berkilap** gagal terbaca | — | **Tidak dapat diuji** di lingkungan ini | Butuh **perangkat nyata + barang fisik**; dijadwalkan uji lapangan (Fase 3/4). Jalur cadangan (input manual/cari nama) sudah ada. |
| **BUG-02** | "Kasir ditolak saat penerimaan barang" | — | **Bukan bug** — perilaku benar | Sesuai matriks (kasir memang tidak boleh penerimaan). Bukti: RB7 kasir `POST /api/penerimaan` → **403**. |
| **BUG-03** | "Menu stok opname di akun pemilik" | — | **Bukan bug** — sudah benar | Menu `/opname` tampil untuk `pemilik` & `penerus_usaha` ([layout.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/layout.tsx#L34-L38)); pemilik `POST /api/opname` → **201** (O1). |
| **BUG-04** | Kerentanan dependency (rantai `exceljs` + `drizzle-kit`) | Sedang (keamanan) | **Sebagian diperbaiki** (2026-12-13) | `npm audit fix` (tanpa `--force`) **menghapus 1 kritis (`cross-spawn`) & 1 rendah** → **14 → 12** (10 moderate, 2 high); tsc/lint/test/build tetap lulus. Sisa 12 hanya dapat ditutup lewat **penurunan breaking `exceljs` 1.7.0** atau `overrides` pada jalur tulis Excel → dicatat sebagai **saran pengembangan lanjutan** (butuh keputusan tim). Jalur rentan (membaca arsip) tidak dipakai aplikasi — ekspor hanya **menulis**. |
| **BUG-05** | Istilah bercampur: **"kredit"/"titipan"**, ejaan "utang/hutang" | Rendah | **Belum diperbaiki** | Dijadwalkan **Fase 3c** (glosarium baku + penyeragaman istilah di seluruh layar/pesan/laporan). |

Temuan kenyamanan/tampilan lain (**Y2–Y6** pada daftar fitur aneh: istilah teknis, navigasi tidak konsisten,
entri ganda "Ubah Harga", celah menu "Cek Stok") adalah prioritas **rendah** dan ditangani di **Fase 3**.

---

## 6. Hal yang belum dapat dibuktikan di lingkungan agen (butuh pengguna/perangkat nyata)

Sesuai Arahan butir 15 & 17, bagian berikut **belum dapat diuji** tanpa perangkat dan barang fisik:

1. **Pemindaian barcode nyata** dengan kamera (kemasan berkilap, izin kamera ditolak) — **BUG-01**.
2. **Mode offline/sinyal lemah** sungguhan (transaksi tersimpan & tersinkron setelah sinyal pulih) dan
   **tutup–buka aplikasi** di tengah transaksi. Logika antrean (Dexie + Service Worker + UUID idempotensi)
   sudah lulus uji otomatis, dan idempotensi klik-ganda lulus di HTTP (**P4**); uji perangkat `[PERLU DIISI]`.
3. **Membuka berkas Excel/PDF hasil ekspor** di aplikasi asli pengguna. Sudah diuji otomatis bahwa berkas
   benar-benar terbentuk (Excel arsip `PK`, PDF `%PDF-` dan dapat dimuat ulang `pdf-lib`).
4. **Dua kasir mengubah stok bersamaan** (konkurensi perangkat nyata).
5. **Uji E2E browser (Playwright):** pada Fase 2 perkakas ini belum dikonfigurasi. Kini sudah
   **tersedia** — [playwright.config.ts](file:///d:/projekan/POS%20mismada%20farm/playwright.config.ts) +
   [e2e/screenshot.spec.ts](file:///d:/projekan/POS%20mismada%20farm/e2e/screenshot.spec.ts) (viewport 360×640 &
   390×844) dipakai untuk menangkap bukti tangkapan layar nyata di Fase 3d (lihat
   [04-hasil-perbaikan.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/04-hasil-perbaikan.md)).
   Seluruh skenario HTTP di laporan ini menjalankan aplikasi sungguhan sehingga memverifikasi perilaku server secara nyata.

---

## 7. Kesimpulan Fase 2

- **149/149 uji lulus** (71 skenario HTTP + 78 uji otomatis). Semua fitur inti berfungsi.
- **1 bug prioritas tinggi (Y1) ditemukan, diperbaiki, dan dikunci dengan tes regresi.**
- Perilaku hak akses seluruh endpoint **sesuai matriks**; tidak ada menu terlarang yang tampil.
- **Tidak ada fitur aneh yang perlu dihapus.** Sisa temuan (istilah, navigasi, dependency) berprioritas
  rendah/sedang dan dicatat sebagai saran lanjutan.
- Mutu kode sehat pasca-perbaikan: **tsc bersih, lint bersih, build sukses (42 rute)**.

**Lanjut ke Fase 3 — Audit Usability berdasarkan journey** (peta journey ke layar, penerapan perbaikan
navigasi/istilah/empty state, dan pengukuran ulang).
