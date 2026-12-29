# Laporan Perbaikan — Desember 2026

Tanggal: 29 Desember 2026. Kondisi awal: `2026-12-audit-kesesuaian.md`.

| Putaran | Isi | Cabang | Keadaan |
|---|---|---|---|
| 1 | Umpan balik kasir: K-01, K-02, T-1 s.d. T-7 | `fix/umpan-balik-desember-2026` | Sudah di `main` (`8fd6a55`) |
| 2 | Uji aplikasi live: D-01 s.d. D-12 | `fix/uji-live-29-desember-2026` | Di `main` (`66b3647`), sudah dideploy; migrasi sudah dijalankan |
| 3 | FR-09, FR-16, peringatan harga jual Rp 0 di Penerimaan | `fix/retur-hutang-harga-penerimaan` | Di `main` (`f7ab3bf`), sudah dideploy; tanpa perubahan skema |
| 4 | Pembatalan sesudah retur | `fix/batal-sesudah-retur` | Di `main` (`f864a23`), sudah dideploy; tanpa perubahan skema |
| 5 | Cek Stok menampilkan semua barang; pesan izin kamera | `fix/daftar-penuh-pesan-kamera` | Digabung ke `main` pada 29 Desember 2026; tanpa perubahan skema. Sesudah ini `main` dibekukan sampai sidang selesai |

Putaran 2 menambah kolom lewat migrasi yang bisa dibatalkan. Keempat trigger tidak disentuh. Semua uji yang mengubah data
memakai PostgreSQL lokal.

**Migrasi sudah dijalankan di produksi** pada 29 Desember 2026 atas persetujuan penanggung jawab, sebelum deploy. Cadangan
produksi dibuat lebih dulu dan lulus uji pulihkan (253 barang, 18 transaksi). U-55 s.d. U-60 juga lulus di atas salinan lokal
data produksi itu.

**Yang belum terbukti:** kecepatan pindai di HP Android asli. Angka di bagian 5 berasal dari komputer dengan kamera
tiruan. K-01 baru boleh dinyatakan selesai setelah daftar periksa bagian 7 diisi kasir.

## 1. Kesesuaian FR, BR, dan matriks

Hanya baris yang berubah atau belum penuh. Baris lain sudah "Sesuai" sejak audit awal.

| Kode | Sebelum | Sesudah | Bukti |
|---|---|---|---|
| FR-01 | Sebagian | Sesuai* | `src/lib/auth/izin.ts`, `src/uji/akses.test.ts` (U-32) |
| FR-02 | Sebagian | Sesuai | `src/app/api/barang/route.ts`, `api/barang/[id]/route.ts` (U-15, U-18) |
| FR-03 | Sebagian | Sebagian | Pindai diperbaiki, `src/components/KameraPemindai.tsx` (U-33 s.d. U-36). Tombol favorit tetap diganti Katalog |
| FR-04, BR-01 | Sebagian | Sesuai | `api/barang/route.ts`, `api/penerimaan/route.ts` (U-15, U-21) |
| FR-06 | Sebagian | Sesuai | `api/penerimaan/route.ts`, `penerimaan/page.tsx` (U-20, U-38, U-39) |
| FR-07 | Sesuai | Sesuai, aman saat dibayar bersamaan | `api/kasbon/route.ts` (U-22, U-23, U-41) |
| FR-09 | Sebagian | Sebagian | Nilai retur benar (U-26); jumlah retur belum dibatasi, lihat 6.2 |
| FR-11 | Sebagian | Sesuai | `opname/page.tsx` (U-16, U-24, U-40) |
| FR-12 | Sebagian | Sesuai | `izin.ts` (U-30, U-32) |
| FR-13, BR-09 | Sebagian | Sesuai | `api/rekap/route.ts`, `src/lib/waktu.ts` (U-31) |
| FR-16 | Sebagian | Sebagian | Belum ada pengingat hutang jatuh tempo, lihat 6.2 |
| FR-17 | Sebagian | Sesuai | `api/barang/route.ts` mencatat `tambah_barang` dan `ubah_barang` (U-15) |
| BR-02 | Sebagian | Sebagian | Favorit diganti Katalog |
| BR-04 | Sebagian | Sebagian | Ambang kedaluwarsa 3 hari masih global (U-25) |
| BR-07 | Sebagian | Sebagian | Alur jual-bayar benar (U-27); pembatalan dan retur titipan belum, lihat 6.2 |

\* Dengan dua peran; lihat 6.1.

Putaran 2 (sebelum = `main` pada `8fd6a55`):

| Kode | Sebelum | Sesudah | Bukti |
|---|---|---|---|
| FR-01, matriks Penjualan | Tidak sesuai | Sesuai | `lib/auth/izin.ts`, `dashboard/page.tsx`, `jual/page.tsx` (U-32, U-43, U-56) |
| FR-02 | Sebagian | Sesuai | `barang.favorit`, `api/barang/[id]/route.ts` (U-45, U-55) |
| FR-03, BR-02 | Sebagian | Sesuai | `jual/page.tsx` `JalurFavorit` (U-45, U-56) |
| FR-04, BR-01 | Sebagian | Sesuai | `lib/domain/harga.ts`, `lib/validasi/barang.ts` (U-47, U-57) |
| FR-08 | Sebagian | Sesuai | `api/notifikasi/route.ts`, `lib/angka.ts` (U-46, U-58) |
| FR-12, BR-10 | Sebagian | Sesuai | `lib/domain/lini.ts`, `api/lini/route.ts` (U-51, U-58) |
| FR-13, BR-09 | Server sesuai, label salah | Sesuai | `rekap/page.tsx` (U-50, U-59) |
| FR-14 | Sebagian | Sesuai | `api/laporan/route.ts`, `laporan/page.tsx`, `lib/domain/ekspor.ts` (U-49) |
| FR-18, NFR-05 | Sebagian | Sesuai di komputer | `(app)/layout.tsx`, `manifest.webmanifest` (U-54, U-60); pemasangan di Android belum diuji |
| FR-09 | Sebagian | Sesuai (putaran 3) | `api/retur/route.ts`, `api/retur/sumber/route.ts` (U-61, U-62, U-65) |
| FR-16 | Sebagian | Sesuai (putaran 3) | `api/notifikasi/route.ts` (U-63, U-65) |
| BR-04, BR-07 | Sebagian | Sebagian | Tetap usulan, lihat 6.2 |

Matriks final dua peran: semua baris kini cocok di server dan menu (U-32, `navigasi.test.ts`).

| Matriks hak akses (putaran 1) | Kasir sebelum | Kasir sesudah | Bukti |
|---|---|---|---|
| Penerimaan barang | 403, menu tidak ada | V | U-20, U-32, U-38 |
| Titip jual | 403, menu tidak ada | V | U-32 |
| Pengeluaran | 403, menu tidak ada | V (Hutang Pemasok tetap X) | U-30, U-32 |
| Sumber retur **pemasok** (memuat harga beli) | 200, bocor | 403 | U-32 |
| Baris lain | Sesuai | Tidak berubah | U-32 memeriksa 37 pasangan metode dan rute untuk dua peran, serta tanpa masuk |

## 2. Perbaikan

| Kode | Penyebab | Perubahan | Commit | Tes | Status |
|---|---|---|---|---|---|
| K-01 | Kamera dibuka-tutup tiap barang, tanpa cadangan saat `BarcodeDetector` tidak berfungsi, dan setiap kode dicari ke server | Kamera dibuka sekali; hanya area bingkai yang dibaca tiap 120 ms; 6 format; ZXing di worker; indeks barcode lokal; beep dan getar; senter, zoom, ganti kamera; kolom barcode selalu siap untuk pemindai Bluetooth | `c3968e4` | U-19, U-33 s.d. U-36, `pemindai.test.ts` | Lulus di komputer; **menunggu uji HP** |
| K-02 | Satu-satunya isian "stok" pada form adalah Stok Minimum, dan Hitung Stok menunggu persetujuan tanpa memberi tahu. Keduanya menghasilkan stok 0 | Isian "Stok sekarang di warung" membuat batch dalam satu transaksi; Stok Minimum diberi nama ulang; Hitung Stok menampilkan pesan dan langsung menawarkan Setujui; tautan "Isi stok"; data luring ditandai | `35f0842`, `c8b3729` | U-15 s.d. U-18, U-24, U-37, U-40 | Diperbaiki |
| T-1 | Balasan galat `/api/barang` dibaca seperti data, sehingga seluruh layar runtuh | Semua balasan diperiksa; pesan galat tampil; layar cadangan "Coba Lagi". Hitung Stok, Retur, dan Keuangan punya pola yang sama dan ikut diperbaiki | `c8b3729`, `0c3a696` | U-20, U-38, U-39 | Diperbaiki |
| T-2 | Tidak ada cara mengubah barang setelah dibuat | Ubah Barang dengan isian barcode dan tombol Pindai; barcode ganda ditolak dengan menyebut nama barangnya | `35f0842` | U-18, U-37 | Diperbaiki |
| T-3 | Permintaan perubahan peran | Dua peran ditetapkan final oleh pemilik usaha. Dibuktikan: akun Pemilik bisa lebih dari satu; ubah harga, persetujuan opname, dan pembatalan tercatat; pembatalan wajib alasan | — (tanpa perubahan kode) | U-29, U-44 | Selesai |
| T-4 | Tombol kecil di sudut | Tombol besar "Tambah Barang Baru" di Stok, dan pintasan di Beranda Pemilik | `35f0842`, `c8b3729` | U-37 | Diperbaiki |
| T-5 | Commit `cfceb06` mencabut hak Kasir | Hak dikembalikan sesuai matriks, di server dan menu | `0c3a696` | U-20, U-32, U-38 | Diperbaiki |
| T-6 | Tombol bergantung pada permintaan kedua ke server (tidak muncul bila lambat), dan tidak ada pesan sukses | Peran diambil sekali untuk seluruh aplikasi; pesan "tercatat, sisa Rp…"; baris dikunci saat bayar | `2d5eb28`, `c8b3729` | U-22, U-23, U-41 | Diperbaiki |
| T-7 | 7 kerentanan; cadangan belum pernah teruji | 0 kerentanan; HTTPS produksi diperiksa; panduan dan uji pulihkan lokal lulus | `9dcc97a`, `a174ece` | U-42, `docs/operasional/backup-restore.md` | Diperbaiki; cadangan produksi pertama dibuat dan diuji pulihkan 29 Desember 2026 |
| D-01 | Izin `PENJUALAN` Pemilik hanya "lihat" | Izin menjadi "ubah"; menu dan pintasan Jual Barang tampil; layar Jual yang sama dengan Kasir | `e7e64ee` | U-32, U-43, U-56 | Diperbaiki |
| D-02 | Kolom favorit pernah dihapus | Kolom `favorit`; tab Favorit bertombol 112 px (≥ 10 mm); ditandai dari Ubah Barang; Katalog menjadi pencarian di dalam tab | `9f915eb`, `87025d2`, `e7e64ee` | U-45, U-55, U-56 | Diperbaiki |
| D-03 | Data, bukan kode | Kode sudah mendukung lebih dari satu Pemilik | — | U-44 | **Menunggu** pengaktifan akun oleh pemilik |
| D-04 | Kolom NUMERIC terbaca sebagai teks `"15.000"` | API mengirim angka; satu `formatJumlah` di semua layar | `040aa3a`, `87025d2` | U-46, U-58 | Diperbaiki |
| D-05 | Harga beli 0 diterima dan dihitung sebagai laba 100% | Wajib diisi untuk barang; peringatan bila janggal; saringan di Cek Stok; laporan dan ekspor menandai laba belum akurat | `87025d2`, `d9d3639` | U-47, U-48, U-49, U-57 | Kode diperbaiki; **data lama menunggu diisi** |
| D-06 | Harga jual 0 diterima | Ditolak untuk barang (jasa boleh) di Tambah Barang dan Ubah Harga; saringan "Harga jual Rp 0" | `87025d2` | U-47, U-48, U-57 | Kode diperbaiki; **data lama menunggu diisi** |
| D-07 | Tidak ada cara menonaktifkan data | Kolom `aktif`; baris nonaktif tidak tampil dan tidak dihitung; skrip dan langkah disiapkan | `9f915eb`, `b8dba7d`, `dcf6a86` | U-52 | **Skrip belum dijalankan** |
| D-08 | Label "(opsional)" keliru; server sudah menolak | Label "(wajib bila ada selisih)"; tombol Simpan & Kunci memeriksa lebih dulu | `da3f045` | U-31, U-50, U-59 | Diperbaiki |
| D-09 | Lini Umum tidak pernah dibuat | Dibuat lewat migrasi; hanya untuk pengeluaran; ditolak untuk barang dan penjualan; hanya di konsolidasi | `9f915eb`, `a345c40` | U-51, U-58 | Diperbaiki |
| D-10 | Tidak ada spasi antara nama dan label | Badge "Jasa" terpisah | `87025d2` | U-57 | Diperbaiki |
| D-11 | Data lama sebelum K-02 | Tidak ada perubahan kode; jumlahnya dihitung `npm run daftar:harga-kosong` | — | U-15 | **Menunggu** Hitung Stok oleh pemilik |
| D-12 | Manifest hanya memuat SVG; saat luring aplikasi dialihkan ke halaman masuk | Ikon PNG 192 dan 512, maskable, `apple-touch-icon`; saat tanpa sinyal memakai identitas terakhir (nama dan peran saja), dihapus saat keluar. `sw.js` tidak diubah | `66766ca` | U-54, U-60 | Lulus di komputer; **menunggu uji HP** |
| FR-09 | Jumlah retur tidak diperiksa | Retur pelanggan dibatasi jumlah dibeli dikurangi yang sudah diretur, dan transaksi batal ditolak. Retur pemasok dibatasi jumlah diterima dan stok yang ada. Barang dikunci saat menyimpan agar dua retur bersamaan tidak lolos | `7114f6c` | U-61, U-62, U-65 | Diperbaiki |
| FR-16 | Notifikasi tidak memuat hutang | Kartu "Hutang Pemasok Jatuh Tempo": tiga hari ke depan dan yang sudah lewat; hanya untuk Pemilik | `ef14be4` | U-63, U-65 | Diperbaiki |
| D-06 (lanjutan) | Penerimaan diam bila harga jual Rp 0 | Peringatan per barang, tidak menghalangi | `5dee96f` | U-64, U-65 | Diperbaiki |
| BR-13 (lanjutan) | Pembatalan mengembalikan stok penuh walau sebagian sudah kembali lewat retur: jual 3, retur 1, batal menghasilkan 4 | Yang dikembalikan hanya jumlah terjual dikurangi yang sudah diretur, per baris penjualan, termasuk barang titipan. Transaksi dan barang dikunci agar retur dan pembatalan bersamaan tidak menggandakan stok | `3bc38ef` | U-66 s.d. U-69 | Diperbaiki |
| Cek Stok | Daftar dibatasi 200 baris | Batas menjadi 1.000, sehingga semua barang tampil; bila kelak lebih, tetap tertulis "Tampil … dari …" | `3fc4fe4` | U-70, U-71 | Diperbaiki |
| Pesan kamera | Teks masih menyebut "pakai Katalog" | Menjadi "pakai tab Favorit" | `3fc4fe4` | U-36, `pemindai.test.ts` | Diperbaiki |

Pemindai pada Tambah/Ubah Barang memakai komponen kamera yang sama dengan layar Jual (`KameraPemindai`), jadi P5 tidak
butuh perubahan.

Catatan D-05, D-06, D-11: angka "dari 200 barang" kemungkinan terlalu kecil. Daftar dibatasi 200 baris dan versi lama
menampilkannya sebagai jumlah total. Sejak putaran 5 semua barang tampil.

Catatan K-02: cara mana yang dipakai kasir saat menemukan stok 0 tidak diketahui pasti. Kedua cara di atas terbukti
menghasilkan stok 0 pada versi lama. Barang yang **sudah terlanjur** 0 di produksi perlu diisi lewat Hitung Stok atau
Penerimaan.

HTTPS produksi: `https` membalas 200 dengan HSTS, `http` dialihkan (308), dan API tanpa masuk membalas 401.

## 3. Skenario uji baru (format Tabel H.4)

| Kode | Skenario | Hasil diharapkan | Hasil |
|---|---|---|---|
| U-15 | Tambah barang baru dengan stok awal 12 | `v_stok_barang` 12, satu batch, riwayat harga dan log tercatat | Lulus |
| U-16 | Stok 12, terima 5, jual 3, hitung fisik 10 | 17, 14, tetap 14 sebelum disetujui, lalu 10 | Lulus |
| U-17 | Jasa diberi stok awal; jasa dijual (BR-11) | Ditolak; tidak ada batch | Lulus |
| U-18 | Ubah barcode; barcode ganda; mengubah stok lewat Ubah Barang | Tersimpan; 409 menyebut nama barang; 400 | Lulus |
| U-19 | Muat daftar barcode; cari kode asing | Harga beli tersembunyi dari Kasir; tidak ada barang baru | Lulus |
| U-20 | Kasir mencatat penerimaan tunai, kredit, titipan | Stok bertambah; hutang terbentuk; batch titipan terpisah | Lulus |
| U-21 | Harga beli berubah saat penerimaan (BR-01) | Riwayat bertambah; baris lama tidak bisa diubah | Lulus |
| U-22 | Kasbon 10.000 dibayar 4.000 lalu 6.000 (FR-07) | Belum, sebagian, lunas; kas masuk 10.000 | Lulus |
| U-23 | Dua pelunasan penuh bersamaan | Hanya satu yang tercatat | Lulus |
| U-24 | Opname tanpa alasan; disetujui dua kali (FR-11) | Ditolak; stok berubah sekali | Lulus |
| U-25 | Notifikasi stok, kedaluwarsa, kasbon (FR-08) | Batas tepat: stok ≤ minimum, ≤ 3 hari | Lulus |
| U-26 | Retur pelanggan dan pemasok (FR-09) | Memakai harga transaksi asal dan harga beli | Lulus |
| U-27 | Titipan 10, laku 4, dibayar 5.000 (FR-10) | Kewajiban 12.000, sisa 7.000 | Lulus |
| U-28 | Daftar belanja (FR-19) | Hanya barang di bawah minimum, dengan kekurangannya | Lulus |
| U-29 | Pembatalan (BR-13) | Alasan wajib; stok kembali; baris tidak bisa dihapus | Lulus |
| U-30 | Pengeluaran per lini dan laba-rugi (FR-12, FR-14, BR-10) | Omzet 50.000, laba kotor 20.000, laba bersih 13.000 | Lulus |
| U-31 | Rekap kas (FR-13, BR-09) | Kas seharusnya 141.000; selisih wajib keterangan; terkunci permanen | Lulus |
| U-32 | Hak akses tiap peran di tiap rute | Sesuai matriks; tanpa masuk 401 | Lulus |
| U-33 | Lima transaksi pindai beruntun | Semua tersimpan; kamera dibuka 1 kali | Lulus (kamera tiruan) |
| U-34 | Ganti barang di depan kamera | Dua barang masuk keranjang tanpa menutup kamera | Lulus (kamera tiruan) |
| U-35 | Pemindai Bluetooth mengetik tanpa mengetuk kolom | Barang masuk keranjang; kode asing hanya memberi pesan | Lulus (papan ketik tiruan) |
| U-36 | Izin kamera ditolak | Ada petunjuk izin; kode bisa diketik | Lulus |
| U-37 | Pemilik menambah barang dari Beranda, stok 12 | Daftar langsung menampilkan 12 pcs | Lulus |
| U-38 | Kasir mencatat penerimaan 5 di layar | Harga beli kosong ditolak; stok 17 | Lulus |
| U-39 | Server galat di Penerimaan, Hitung Stok, Retur | Pesan galat; layar tetap ada | Lulus |
| U-40 | Hitung Stok sampai disetujui di layar | Ada pesan "stok BELUM berubah"; lalu berubah | Lulus |
| U-41 | Kasir mencatat cicilan lalu melunasi | "Sisa Rp 6.000", lalu "Kasbon lunas" | Lulus |
| U-42 | Ekspor laporan ke Excel | Berkas `.xlsx` bisa dibuka dan berisi | Lulus |
| U-43 | Pemilik menjual tunai dan kasbon, menerima pelunasan, mencatat retur | Berhasil; riwayat dan log atas nama Pemilik | Lulus |
| U-44 | Akun Pemilik kedua mengubah harga, menyetujui opname, membatalkan | Semua tercatat atas namanya; batal tanpa alasan ditolak | Lulus |
| U-45 | Tandai dan lepas favorit; form lama menyimpan; Kasir mencoba | Bawaan tidak favorit; tanda tidak lepas sendiri; Kasir 403 | Lulus |
| U-46 | Jumlah `"15.000"` dari basis data | Tampil "15"; API mengirim angka | Lulus |
| U-47 | Harga Rp 0 di Tambah Barang, Ubah Harga, Penerimaan; jasa Rp 0 | Barang ditolak, jasa diterima; harga janggal hanya diperingatkan | Lulus |
| U-48 | Saringan "Harga beli kosong" dan "Harga jual Rp 0" | Daftar tepat; Kasir 403 | Lulus |
| U-49 | Laporan dengan barang tanpa harga beli, termasuk ekspor | Margin tidak ditampilkan, ada tanda "belum akurat" | Lulus |
| U-50 | Kunci rekap berselisih dengan keterangan kosong atau spasi | Ditolak | Lulus |
| U-51 | Pengeluaran lini Umum; barang dan penjualan lini Umum | Masuk konsolidasi, tidak di tabel per lini; barang dan penjualan ditolak | Lulus |
| U-52 | Data QA dinonaktifkan | Hilang dari daftar, rekap, laporan; baris tetap ada | Lulus |
| U-53 | Migrasi dibatalkan, dipasang, diulang | Kolom kembali seperti semula; trigger utuh | Lulus |
| U-54 | Ikon pada manifest | Ada 192, 512, maskable; ukuran berkas sesuai | Lulus |
| U-55 | Layar: Pemilik menandai favorit | Badge "Favorit" muncul | Lulus |
| U-56 | Layar: Pemilik menjual dari Beranda lewat Favorit | Satu ketukan menambah satu; tersimpan atas nama Pemilik | Lulus |
| U-57 | Layar: harga kosong, harga janggal, badge Jasa, saringan | Pesan tampil; saringan tidak ada di akun Kasir | Lulus |
| U-58 | Layar: Notifikasi, Daftar Belanja, pilihan lini | "sisa 48 / min 60 pcs"; Umum hanya di Pengeluaran | Lulus |
| U-59 | Layar: Simpan & Kunci dengan selisih tanpa keterangan | Ditolak dengan pesan | Lulus |
| U-60 | Layar: mode pesawat, muat ulang Jual, jual, lalu sambung lagi | Jual terbuka; penjualan masuk antrean, lalu stok berkurang | Lulus (sinyal diputus tiruan) |
| U-61 | Beli 3: retur 4; retur 1,5 lalu 2; dua retur bersamaan; transaksi batal | Kelebihan ditolak; hanya satu yang lolos; stok tidak berlebih | Lulus |
| U-62 | Terima 5: retur pemasok 6; 4 lalu 2; melebihi stok; barang tidak ada di penerimaan | Semua kelebihan ditolak | Lulus |
| U-63 | Hutang lewat tempo, 3 hari, 4 hari, tanpa tempo, lunas | Hanya dua yang pertama tampil; Kasir tidak melihat | Lulus |
| U-64 | Penerimaan barang berharga jual Rp 0 | Ada peringatan; penerimaan tetap tersimpan | Lulus |
| U-65 | Layar: ketiga perbaikan di atas | Pesan dan kartu tampil sesuai peran | Lulus |
| U-66 | Jual 3, retur 1, batal | Stok kembali 3 | Lulus (kode lama: 4) |
| U-67 | Sama, untuk barang titipan | Stok kembali 3 | Lulus (kode lama: 4) |
| U-68 | Semua sudah diretur lalu batal; retur 0,5 pada transaksi dengan dua baris barang sama | Stok kembali 3; stok kembali 5 | Lulus (kode lama: 6 pada kasus pertama) |
| U-69 | Retur dan dua pembatalan bersamaan | Satu pembatalan berhasil; stok 3 | Lulus (kode lama: 4) |
| U-70 | Server: daftar berisi 253 barang | Semua terkirim, total 253 | Lulus |
| U-71 | Layar Cek Stok dengan lebih dari 200 barang | Jumlah baris sama dengan jumlah barang | Lulus |

U-13 (Kasir ditolak mencatat penerimaan) **tidak berlaku lagi** karena T-5. U-15 s.d. U-32, U-43 s.d. U-54, U-61 s.d. U-64, dan U-66 s.d. U-69 juga lulus di
PostgreSQL 17 sungguhan, bukan hanya PGlite. Bukti layar: `docs/bukti/iterasi-2/` sampai `iterasi-5/`.

Migrasi juga dicoba pada salinan basis data lokal berisi 136 barang dan 30 transaksi: coba, simpan, ulang, batal, pasang
lagi; jumlah data tidak berubah. Kode **lama** (`8fd6a55`) lulus 93 tes integrasinya di atas skema baru, jadi aman
menjalankan migrasi sebelum deploy.

Menjalankan ulang:

```powershell
npm test                                   # U-15..U-32, U-43..U-54, U-61..U-64, U-66..U-70: tanpa server basis data
# U-33..U-42, U-55..U-60, U-65, U-71: server lokal dengan basis data uji lokal
$env:E2E_BASE_URL="http://localhost:3100"; $env:E2E_PIN="<PIN akun uji>"
npm run test:e2e -- --project=ponsel-360x640
```

## 4. Hasil perintah

| Perintah | Awal | Sesudah putaran 1 | Sesudah putaran 2 |
|---|---|---|---|
| `npm test` | 23 berkas, 239 lulus | 27 berkas, 352 lulus | 365 lulus; putaran 3: 369; putaran 4: 373; **terakhir (putaran 5): 28 berkas, 374 lulus, 0 gagal** |
| `npm run test:e2e` | Tidak ada | 10 lulus | 16 lulus; **terakhir: 18 lulus, 0 gagal** |
| `npm run build` | Berhasil | Berhasil | Berhasil |
| `npm audit` | 7 (5 sedang, 2 tinggi) | 0 | 0 |
| `npx eslint .` | 2 galat | 2 galat | 2 galat yang sama (`pengguna/page.tsx`, `transaksi/page.tsx`), tidak disentuh |

### 4.1 Keadaan data produksi (hanya dibaca, 29 Desember 2026)

| Pemeriksaan | Hasil |
|---|---|
| Barang aktif tipe barang (tanpa jasa) | 239 |
| Harga beli Rp 0 | 112, semuanya lini Kelontong dan semuanya berstok 0 |
| Harga jual Rp 0 | 20, seluruhnya juga berharga beli Rp 0 |
| Stok 0 | 131 |
| Transaksi / dibatalkan / retur pelanggan | 18 / 3 / 3 |
| Retur pada transaksi yang dibatalkan | **0**, jadi tidak ada stok berlebih akibat bug putaran 4 |
| Retur melebihi jumlah terjual | 0 |

Angka ini menggantikan perkiraan D-05, D-06, dan D-11 pada brief ("dari 200 barang").

## 5. Waktu kamera dan pembacaan

Diukur di komputer (Chromium, video EAN-13 1280×720 yang tajam, pembaca ZXing di worker), lima kali buka layar:

| Ukuran | Target | Hasil di komputer | Di HP kasir |
|---|---|---|---|
| Kamera siap | < 1.500 ms | 123–215 ms | Belum diukur |
| Terbaca setelah kamera siap | < 1.000 ms | 103–118 ms | Belum diukur |

Angka ini membuktikan alurnya tidak menambah jeda, **bukan** bahwa HP kasir akan secepat itu: HP lebih lambat, kamera
perlu fokus, dan pencahayaan berbeda. Versi lama tidak diukur, jadi tidak ada angka pembanding.

Mengukur di HP: buka `/jual?debug=1`. Panel hitam menampilkan "kamera siap" dan "waktu baca". Arahkan kamera ke tempat
kosong, tekan **Mulai ukur**, lalu arahkan ke barcode; ulangi 10 kali. Matikan dengan `/jual?debug=0`.

## 6. Perlu keputusan

### 6.1 Peran (T-3)

Repositori sudah memakai dua peran sejak commit `fdfe086`, dan penanggung jawab memutuskan tetap begitu pada
29 Desember 2026. Karena itu Pemilik memegang wewenang pengelola, dan larangan opname untuk Pemilik pada matriks tidak
diterapkan; bila diterapkan, tidak ada akun yang bisa menjalankan opname.

**Ditetapkan final oleh pemilik usaha.** Tabel di bawah hanya arsip pertimbangan. Untuk memisahkan pencatat dan penyetuju
opname, cukup aktifkan akun Pemilik kedua.

Pilihan bila ingin berubah:

| Pilihan | Perubahan | Untung/rugi |
|---|---|---|
| A. Tetap dua peran (dipakai sekarang) | Tidak ada; laporan yang disesuaikan | Paling sederhana; pencatat dan penyetuju opname bisa orang yang sama |
| B. Nama peran bisa diatur | Kolom label pada `peran`; kode tetap memakai nama tetap | Perubahan kecil; hak tidak berubah |
| C. Wewenang pengelola bisa diberikan ke lebih dari satu akun | Kolom `pengguna.wewenang_pengelola`, dan izin dihitung dari peran + wewenang | Sesuai spesifikasi awal dan memisahkan pencatat dari penyetuju; perlu migrasi dan uji ulang U-32 |

Dipakai: A.

### 6.2 Usulan lain (tidak dikerjakan)

1. **BR-09, mohon dikonfirmasi.** Penerimaan **tunai** kini mengurangi kas seharusnya. Ini sesuai rumus BR-09, tetapi bila
   belanja tunai dibayar dari uang di luar laci, rekap akan tampak lebih. Rekap yang sudah terkunci tidak berubah.
2. Ambang kedaluwarsa per barang (BR-04): perlu kolom baru.
3. ~~Pengingat hutang pemasok jatuh tempo (FR-16)~~: selesai di putaran 3.
4. ~~Batasi jumlah retur (FR-09)~~: selesai di putaran 3.
5. Pembatalan dan retur barang titipan: kembalikan sebagai titipan dan kurangi kewajibannya (BR-07).
6. Batasi percobaan PIN dan putuskan sesi akun yang dinonaktifkan; sekarang sesi itu bertahan sampai 12 jam (NFR-03).
7. ~~Tombol favorit~~: selesai di putaran 2.
8. Antrean luring berhenti di kiriman pertama yang ditolak server.
9. PIN bawaan sudah dihapus dari dokumen (29 Desember 2026); PIN diatur oleh pemilik lewat Kelola Pengguna.
10. **Opname oleh Kasir.** Skenario demo pada brief menyebut "opname oleh kasir", tetapi matriks final memberi Kasir X. Yang
    dipakai matriks. Mohon tetapkan mana yang benar.
11. Penjualan barang yang harganya masih Rp 0 belum dicegah di layar Jual, supaya kasir tidak terhenti sebelum datanya
    dilengkapi.
12. Barang bonus dengan harga beli Rp 0 kini ditolak di Penerimaan. Perlu jalur khusus bila sering terjadi.
13. Ketukan Favorit disimpan sebagai jalur `katalog`. Memisahkannya perlu mengubah aturan kolom `jalur_input`.
14. ~~Pembatalan sesudah retur menggandakan stok~~: selesai di putaran 4. Kewajiban ke penitip saat transaksi titipan
    dibatalkan atau diretur **belum** ikut berkurang; itu tetap usulan BR-07 (nomor 5).

### 6.3 Yang perlu ditulis ulang di Laporan Akhir

Naskah Laporan Akhir tidak ada di repositori, jadi nomor di bawah mengikuti brief.

- **Tabel 4.9 (peran dan hak akses):** dua peran, Pemilik memegang wewenang pengelola dan boleh menjual (V); Kasir V untuk penerimaan, titip
  jual, dan pengeluaran. Sebutkan bahwa Pemilik boleh opname dan alasannya.
- **Tabel 6.7 (umpan balik dan tindak lanjut):** pakai tabel bagian 2. Tulis K-01 "menunggu uji HP" sampai bagian 7 terisi.
- **Lampiran H:** tambahkan U-15 s.d. U-71 ke Tabel H.4 dan tandai U-13 tidak berlaku. Jumlah tes menjadi 374,
  ditambah 18 uji layar.
- Tiga jalur input: Pindai Barcode, **Favorit**, Harga Manual. Katalog adalah pencarian di dalam Favorit.
- Bagian yang menyebut `@zxing/browser`: pustaka cadangan menjadi `@zxing/library`.
- ERD dan kamus data: `barang.favorit`; kolom `aktif` pada barang, pemasok, pelanggan, pengeluaran; lini Umum.
- Skor SUS 55,0 belum berubah; ukur ulang setelah kasir memakai versi baru.

### 6.4 Asumsi

- "Beli < 20% dari jual" memakai batas tepat: 20% belum diperingatkan.
- Ubah Barang tidak memuat harga, jadi barang lama berharga Rp 0 tetap bisa diubah datanya, disertai pemberitahuan.
- Penerimaan mewajibkan harga beli saja; harga jual tidak bisa diubah Kasir, jadi tidak menghalangi penerimaan.
- Kolom `aktif` ditambahkan karena Langkah 4 meminta data QA dinonaktifkan tanpa dihapus.
- Item Harga Manual juga ditandai di laporan karena harga belinya tidak diketahui.
- Ukuran layar uji 360 px; tanggal usaha memakai WIB.
- Barcode sama yang tetap di depan kamera dihitung satu kali; jauhkan lalu dekatkan lagi untuk menambah jumlah.
- Kode yang tidak terdaftar harus terbaca dua kali berturut-turut agar salah baca tersaring.
- Retur pemasok dan Daftar Belanja tetap hanya untuk Pemilik, seperti sebelum umpan balik ini.

## 7. Daftar periksa untuk kasir (HP Android asli)

Versi baru harus dipasang di alamat uji lebih dulu. Tutup lalu buka lagi aplikasinya supaya versi lama tidak terpakai.

HP: ____________ Versi Android: ______ Penguji: ____________ Tanggal: ____________

| No | Langkah | Harapan | Hasil / waktu |
|---|---|---|---|
| 1 | Buka `/jual?debug=1`, catat "kamera siap" (5 kali) | Di bawah 1.500 ms | |
| 2 | Pindai 10 barang, catat "waktu baca" | Kebanyakan di bawah 1.000 ms | |
| 3 | Pindai barang di tempat agak gelap, coba Senter dan zoom | Tetap terbaca | |
| 4 | Pindai barang yang sama dua kali (jauhkan dulu) | Jumlah menjadi 2 | |
| 5 | Layani 5 transaksi beruntun seperti saat ramai | Kamera tidak dibuka ulang, tidak ada barang dobel | |
| 6 | Pemilik: Tambah Barang Baru, "Stok sekarang di warung" 12 pcs | Daftar menampilkan 12 pcs | |
| 7 | Kasir: Penerimaan Barang 5 pcs, tunai | Pesan "+5 pcs", stok menjadi 17 | |
| 8 | Kasir: Kasbon, Catat Bayar sebagian lalu Lunasi | Pesan sisa, lalu "Kasbon lunas" | |
| 9 | Tolak izin kamera, lalu ketik barcode | Ada petunjuk izin, barang tetap bisa dimasukkan | |
| 10 | Bila ada pemindai Bluetooth: pindai tanpa mengetuk layar | Barang masuk keranjang | |
| 11 | Pemilik: tandai 3 barang Favorit. Kasir: Jual, Favorit, ketuk masing-masing | Satu ketukan menambah satu; tombol mudah ditekan | |
| 12 | Pemilik: Jual Barang dari Beranda, lalu buka Riwayat Transaksi | Tercatat atas nama Pemilik | |
| 13 | Chrome: menu ⋮, "Instal aplikasi" | Ikon hijau "M" muncul di layar utama, tidak terpotong | |
| 14 | Buka dari ikon itu | Layar penuh tanpa bilah alamat (`standalone`) | |
| 15 | Saat ada sinyal buka Jual dan tab Favorit. Nyalakan mode pesawat, tutup aplikasi, buka lagi, masuk ke Jual | Jual terbuka; barang favorit tampil | |
| 16 | Masih mode pesawat: jual satu barang tunai, lalu matikan mode pesawat | Tersimpan di antrean, lalu terkirim; stok berkurang satu | |
| 17 | Rekap Kas dengan selisih, kosongkan keterangan, tekan Simpan & Kunci | Ditolak dengan pesan | |
