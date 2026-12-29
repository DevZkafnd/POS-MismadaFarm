# Laporan Perbaikan — Umpan Balik Desember 2026

Tanggal: 29 Desember 2026. Cabang: `fix/umpan-balik-desember-2026` (belum digabung, belum dideploy).
Kondisi awal: `2026-12-audit-kesesuaian.md`. Tidak ada perubahan skema dan tidak ada trigger yang disentuh. Basis data
produksi tidak diubah; semua uji memakai PostgreSQL lokal.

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

| Matriks hak akses | Kasir sebelum | Kasir sesudah | Bukti |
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
| T-3 | Permintaan perubahan peran | Tidak dikerjakan, hanya usulan | — | — | Lihat 6.1 |
| T-4 | Tombol kecil di sudut | Tombol besar "Tambah Barang Baru" di Stok, dan pintasan di Beranda Pemilik | `35f0842`, `c8b3729` | U-37 | Diperbaiki |
| T-5 | Commit `cfceb06` mencabut hak Kasir | Hak dikembalikan sesuai matriks, di server dan menu | `0c3a696` | U-20, U-32, U-38 | Diperbaiki |
| T-6 | Tombol bergantung pada permintaan kedua ke server (tidak muncul bila lambat), dan tidak ada pesan sukses | Peran diambil sekali untuk seluruh aplikasi; pesan "tercatat, sisa Rp…"; baris dikunci saat bayar | `2d5eb28`, `c8b3729` | U-22, U-23, U-41 | Diperbaiki |
| T-7 | 7 kerentanan; cadangan belum pernah teruji | 0 kerentanan; HTTPS produksi diperiksa; panduan dan uji pulihkan lokal lulus | `9dcc97a`, `a174ece` | U-42, `docs/operasional/backup-restore.md` | Diperbaiki; cadangan **produksi** belum dijalankan |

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

U-13 (Kasir ditolak mencatat penerimaan) **tidak berlaku lagi** karena T-5. U-15 s.d. U-31 juga lulus di PostgreSQL 17
sungguhan, bukan hanya PGlite. Bukti layar: `docs/bukti/iterasi-2/`.

Menjalankan ulang:

```powershell
npm test                                   # U-15 s.d. U-32, tanpa server basis data
# U-33 s.d. U-42: server lokal dengan basis data uji lokal
$env:E2E_BASE_URL="http://localhost:3100"; $env:E2E_PIN="<PIN akun uji>"
npm run test:e2e -- --project=ponsel-360x640
```

## 4. Hasil perintah

| Perintah | Sebelum | Sesudah |
|---|---|---|
| `npm test` | 23 berkas, 239 lulus | 27 berkas, 352 lulus, 0 gagal |
| `npm run test:e2e` | Tidak ada | 10 lulus, 0 gagal |
| `npm run build` | Berhasil | Berhasil |
| `npm audit` | 7 (5 sedang, 2 tinggi) | 0 |
| `npx eslint src` | 2 galat | 2 galat yang sama (`pengguna/page.tsx`, `transaksi/page.tsx`), tidak disentuh |

## 5. Waktu kamera dan pembacaan

Diukur di komputer (Chromium, video EAN-13 1280×720 yang tajam, pembaca ZXing di worker), lima kali buka layar:

| Ukuran | Target | Hasil di komputer | Di HP kasir |
|---|---|---|---|
| Kamera siap | < 1.500 ms | 135–215 ms | Belum diukur |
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

Pilihan bila ingin berubah:

| Pilihan | Perubahan | Untung/rugi |
|---|---|---|
| A. Tetap dua peran (dipakai sekarang) | Tidak ada; laporan yang disesuaikan | Paling sederhana; pencatat dan penyetuju opname bisa orang yang sama |
| B. Nama peran bisa diatur | Kolom label pada `peran`; kode tetap memakai nama tetap | Perubahan kecil; hak tidak berubah |
| C. Wewenang pengelola bisa diberikan ke lebih dari satu akun | Kolom `pengguna.wewenang_pengelola`, dan izin dihitung dari peran + wewenang | Sesuai spesifikasi awal dan memisahkan pencatat dari penyetuju; perlu migrasi dan uji ulang U-32 |

Saran: A sekarang, C bila nanti ada orang kedua yang ikut mengelola.

### 6.2 Usulan lain (tidak dikerjakan)

1. **BR-09, mohon dikonfirmasi.** Penerimaan **tunai** kini mengurangi kas seharusnya. Ini sesuai rumus BR-09, tetapi bila
   belanja tunai dibayar dari uang di luar laci, rekap akan tampak lebih. Rekap yang sudah terkunci tidak berubah.
2. Ambang kedaluwarsa per barang (BR-04): perlu kolom baru.
3. Pengingat hutang pemasok jatuh tempo (FR-16).
4. Batasi jumlah retur sesuai jumlah yang dibeli (FR-09).
5. Pembatalan dan retur barang titipan: kembalikan sebagai titipan dan kurangi kewajibannya (BR-07).
6. Batasi percobaan PIN dan putuskan sesi akun yang dinonaktifkan; sekarang sesi itu bertahan sampai 12 jam (NFR-03).
7. Tombol favorit (FR-03/BR-02): kembalikan, atau ubah spesifikasinya menjadi Katalog.
8. Membuka aplikasi saat luring mengarahkan ke halaman masuk, dan antrean luring berhenti di kiriman pertama yang
   ditolak server.
9. PIN akun awal `123456` tertulis di dokumentasi repo. Pastikan PIN produksi sudah diganti.

### 6.3 Yang perlu ditulis ulang di Laporan Akhir

Naskah Laporan Akhir tidak ada di repositori, jadi nomor di bawah mengikuti brief.

- **Tabel 4.9 (peran dan hak akses):** dua peran, Pemilik memegang wewenang pengelola; Kasir V untuk penerimaan, titip
  jual, dan pengeluaran. Sebutkan bahwa Pemilik boleh opname dan alasannya.
- **Tabel 6.7 (umpan balik dan tindak lanjut):** pakai tabel bagian 2. Tulis K-01 "menunggu uji HP" sampai bagian 7 terisi.
- **Lampiran H:** tambahkan U-15 s.d. U-42 ke Tabel H.4 dan tandai U-13 tidak berlaku. Jumlah tes menjadi 352.
- Bagian yang menyebut favorit atau `@zxing/browser`: favorit menjadi Katalog; pustaka cadangan menjadi `@zxing/library`.
- Skor SUS 55,0 belum berubah; ukur ulang setelah kasir memakai versi baru.

### 6.4 Asumsi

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
