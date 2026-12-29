# Audit Kesesuaian — POS Mobile Mismada Farm

Tanggal audit: 29 Desember 2026. Kode yang diaudit: `main` pada commit `d207768` (**sebelum** perbaikan).
Hasil sesudah perbaikan ada di `2026-12-laporan-perbaikan.md`.

Cara audit: membaca seluruh skema, 27 berkas Route Handler, dan layar aplikasi; lalu menjalankan build lama
terhadap PostgreSQL 17 **lokal** (bukan produksi) untuk mereproduksi keluhan.

## 0. Beda penting antara spesifikasi dan repositori

| Hal | Spesifikasi | Kenyataan di repo |
|---|---|---|
| Peran Pengelola/Penerus | Ada, jangan dihapus (T-3) | **Sudah dihapus** oleh commit `fdfe086`; haknya dialihkan ke Pemilik. `scripts/migrasi-peran.ts` menghapusnya dari basis data |
| Tombol favorit (FR-03, BR-02) | Ada | **Sudah dihapus** oleh commit `c237c35`; diganti jalur Katalog. Kolom `barang.favorit` ikut dibuang |
| Trigger pengaman | 3 | 3 fungsi, dipasang sebagai 4 trigger (tolak-hapus dipasang di 2 tabel) |

Keputusan 29 Desember 2026 (penanggung jawab repo): **tetap dua peran**. Kolom "Pengelola/Penerus" pada matriks
dibaca sebagai wewenang Pemilik, sehingga larangan opname bagi Pemilik tidak diterapkan (kalau diterapkan, tidak ada
akun yang bisa menjalankan FR-11/BR-08).

## 1. Kebutuhan fungsional

| Kode | Status | Bukti | Catatan |
|---|---|---|---|
| FR-01 | Sebagian | `src/lib/auth/izin.ts`, `rbac.ts` `requireIzin` | Mekanisme dua lapis ada, tetapi isi matriks kasir tidak sesuai (T-5) |
| FR-02 | Sebagian | `src/app/api/barang/route.ts` `POST` | Data barang tidak bisa diubah setelah dibuat (tidak ada rute ubah); isian stok awal tidak ada (K-02) |
| FR-03 | Sebagian | `jual/page.tsx`, `api/penjualan/route.ts` | Pindai lambat (K-01); favorit diganti Katalog |
| FR-04 | Sebagian | `api/barang/[id]/harga/route.ts` | Barang baru dari form dan harga beli dari penerimaan tidak menambah `riwayat_harga` |
| FR-05 | Sesuai | `api/penjualan`, `penerimaan`, `retur`, `opname/[id]/setujui` | |
| FR-06 | Sebagian | `api/penerimaan/route.ts` | Server benar; layar runtuh bila `/api/barang` gagal (T-1); kasir ditolak (T-5) |
| FR-07 | Sesuai | `api/kasbon/route.ts` | Tanpa kunci baris saat dua pembayaran bersamaan |
| FR-08 | Sesuai | `api/notifikasi/route.ts` | |
| FR-09 | Sebagian | `api/retur/route.ts` | Jumlah retur tidak dibatasi jumlah yang dibeli |
| FR-10 | Sesuai | `api/penerimaan`, `penjualan`, `titip` | |
| FR-11 | Sebagian | `api/opname/*` | Server benar; pesan "menunggu persetujuan" tidak pernah tampil |
| FR-12 | Sebagian | `api/pengeluaran/route.ts` | Kasir ditolak, padahal matriks V |
| FR-13 | Sebagian | `api/rekap/route.ts` | Lihat BR-09 |
| FR-14 | Sesuai | `api/laporan/route.ts`, `domain/laporan.ts` | Angka ada di menu Laporan; "Dasbor" hanya menu |
| FR-15 | Sesuai | `domain/ekspor.ts`, `laporan/page.tsx` `navigator.share` | |
| FR-16 | Sebagian | `api/hutang/route.ts` | Pencatatan dan pembayaran ada; **pengingat jatuh tempo hutang tidak ada** di notifikasi |
| FR-17 | Sebagian | `lib/log.ts`, `api/transaksi/[id]/batal` | Tambah barang tidak tercatat di log |
| FR-18 | Sesuai | `lib/offline/*`, `public/sw.js` | |
| FR-19 | Sesuai | `api/belanja/route.ts` | |

## 2. Aturan bisnis

| Kode | Status | Bukti | Catatan |
|---|---|---|---|
| BR-01 | Sebagian | `riwayat_harga`, trigger tambah-saja | Lihat FR-04 |
| BR-02 | Sebagian | `validasi/penjualan.ts` | Harga manual sesuai; favorit diganti Katalog |
| BR-03 | Sesuai | `domain/stok.ts` `alokasiFefo` | |
| BR-04 | Sebagian | `api/notifikasi/route.ts` | Ambang 3 hari berlaku global, bukan per barang (butuh kolom baru) |
| BR-05 | Sesuai | `domain/saldo.ts` `statusDariSaldo` | |
| BR-06 | Sesuai | `domain/retur.ts` | |
| BR-07 | Sebagian | `api/penjualan/route.ts` | Pembatalan dan retur barang titipan mengembalikan stok sebagai milik sendiri dan tidak menurunkan kewajiban |
| BR-08 | Sesuai | `api/opname/[id]/setujui` | |
| BR-09 | Sebagian | `domain/kas.ts`, `api/rekap/route.ts` | Penerimaan **tunai** tidak dihitung sebagai pembayaran tunai ke pemasok; tanggal memakai jam UTC server sehingga catatan pukul 00.00–07.00 WIB masuk hari sebelumnya |
| BR-10 | Sesuai | `domain/laporan.ts` | |
| BR-11 | Sesuai | `api/penjualan`, `penerimaan` | |
| BR-12 | Sesuai | Tidak ada fitur kuota | |
| BR-13 | Sesuai | trigger `trg_tolak_hapus_*`, `api/transaksi/[id]/batal` | |

## 3. Matriks hak akses

"Pemilik" memegang wewenang Pemilik + Pengelola. Server = respons API; Tampilan = `src/lib/navigasi.ts` dan tombol.

| Fitur | Harapan (Pemilik / Kasir) | Server | Tampilan | Status |
|---|---|---|---|---|
| Penjualan | L / V | L / V | L / V | Sesuai |
| Retur pelanggan, pelunasan kasbon | V / V | V / V | V / V | Sesuai |
| Penerimaan barang | V / V | V / **403** | V / **tidak ada** | Tidak sesuai |
| Titip jual | V / V | V / **403** | V / **tidak ada** | Tidak sesuai |
| Cek stok dan harga | V / V | V / V | V / V | Sesuai |
| Ubah master barang dan harga | V / X | V / 403 | V / X | Sesuai |
| Stok opname dan persetujuan | V / X | V / 403 | V / X | Sesuai (lihat bagian 0) |
| Hutang pemasok | V / X | V / 403 | V / X | Sesuai |
| Pengeluaran | V / V | V / **403** | V / **tidak ada** | Tidak sesuai |
| Rekap harian | V / V | V / V | V / V | Sesuai |
| Pembatalan transaksi | V / X | V / 403 | V / X | Sesuai |
| Laporan laba-rugi, ekspor | V / X | V / 403 | V / X | Sesuai |
| Kelola pengguna | V / X | V / 403 | V / X | Sesuai |
| Riwayat aktivitas | V / X | V / 403 | V / X | Sesuai |

Kebocoran tambahan: `GET /api/retur/sumber?jenis=pemasok` hanya memeriksa sesi, sehingga kasir (yang tidak berhak atas
retur pemasok) menerima **200** berisi harga beli.

## 4. Kebutuhan non-fungsional

| Kode | Status | Catatan |
|---|---|---|
| NFR-01 | Belum terpenuhi | SUS 55,0 (target 68), K-01, T-4 |
| NFR-02 | Sebagian | Lihat BR-09 dan pembayaran bersamaan |
| NFR-03 | Sebagian | PIN bcrypt, cookie HMAC, HTTPS dan HSTS ada. Belum ada pembatasan percobaan PIN; akun yang dinonaktifkan tetap masuk sampai sesinya habis (12 jam) |
| NFR-04 | Sesuai | Kecuali kebocoran harga beli di atas |
| NFR-05 | Sebagian | HP tanpa layanan `BarcodeDetector` yang berfungsi tidak dialihkan ke cadangan |
| NFR-06, NFR-07 | Sesuai | Backup belum pernah diuji (T-7) |
| NFR-08 | Tidak terpenuhi | K-01 |

## 5. Reproduksi keluhan (build lama, basis data lokal)

| Kode | Langkah | Hasil |
|---|---|---|
| K-02 a | Tambah Barang, isi 12 pada satu-satunya kolom bertuliskan stok ("Stok Minimum"), simpan | Barang tersimpan, stok **0** |
| K-02 b | Hitung Stok, isi fisik 12, Simpan Opname | Stok **0** dan **tidak ada pesan apa pun**; opname diam-diam menunggu persetujuan |
| K-02 c | Penerimaan 12 | Stok 12 (benar) |
| T-1 | Buka Penerimaan saat `/api/barang` membalas galat | Seluruh layar hilang: `Cannot read properties of undefined (reading 'slice')`. Hitung Stok dan Retur runtuh dengan cara yang sama |
| T-5 | Kasir membuka/mencatat penerimaan | 403 / 403 |
| T-6 | Catat Bayar sebagai kasir dan pemilik | Tersimpan, tetapi tanpa pesan sukses. Bila `/api/auth/me` lambat atau gagal, tombolnya **tidak muncul** |

## 6. Kondisi awal alat uji

| Perintah | Hasil |
|---|---|
| `npm test` | 23 berkas, 239 tes, semua lulus (tidak ada tes yang memakai basis data) |
| `npm run build` | Berhasil |
| `npm audit` | 7 temuan: 5 sedang, 2 tinggi (`uuid` dan `unzipper` lewat `exceljs`, `esbuild` lewat `drizzle-kit`) |
| `npx eslint src` | 2 galat lama (`pengguna/page.tsx`, `transaksi/page.tsx`) |
