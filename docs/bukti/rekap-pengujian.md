# Rekap Bukti Pengujian — POS Mismada Farm

Dokumen ini menjadi satu berkas rekap untuk laporan progres Bab IV. Dokumen
menggabungkan hasil pengujian yang sudah memiliki bukti dengan protokol yang
belum dijalankan. Status `Lulus` hanya digunakan untuk hasil yang benar-benar
telah diuji; bagian yang belum memiliki bukti ditandai `Belum diuji` atau
`Perlu diisi`.

## 1. Ringkasan status

| Area | Status saat ini | Bukti/rincian |
|---|---|---|
| Uji fungsional iterasi 1 | 14 skenario tercatat lulus, dengan catatan beberapa hasil berbasis unit/logika | Bagian 2 |
| Unit dan validasi keamanan otomatis | 20 tes fokus lulus | Bagian 3 |
| Seluruh tes otomatis | 76 tes lulus | Bagian 3 |
| Build produksi | Berhasil, 42 rute | Bagian 3 |
| Pemeriksaan rahasia pada file kerja | Lulus | Bagian 3 |
| Audit dependency | Ada 2 temuan moderate pada `uuid` melalui `exceljs`; tindak lanjut perlu dilakukan | Bagian 3 |
| Uji keamanan manual penuh | Sebagian; belum semua skenario dibuktikan | Bagian 4 |
| Acceptance testing bersama pengguna | Belum diuji | Bagian 5 |
| Usability testing dan SUS | Belum diuji | Bagian 6 |
| Cross-device pada HP karyawan | Belum diuji; data perangkat belum diisi | Bagian 7 |
| Backup dan pemulihan database | Belum berhasil dibuat di mesin ini karena `pg_dump` tidak tersedia | Bagian 8 |

## 2. Uji fungsional awal — Iterasi 1

- Tanggal uji tercatat: 2026-11-19.
- Lingkungan tercatat: `next dev` lokal dan PostgreSQL 18.
- Bukti sumber: `docs/bukti/iterasi-1/uji-blackbox.md`.
- Catatan: kredensial PIN tidak disalin ke rekap ini.

| ID | Kebutuhan | Hasil yang diperiksa | Hasil tercatat | Status |
|---|---|---|---|---|
| U-01 | FR-01 | Login untuk Pemilik, Penerus Usaha, dan Kasir | Login mengembalikan data pengguna dan cookie sesi | Lulus |
| U-02 | F02/FR-02 | Pencocokan barcode terdaftar | Barang ditemukan oleh fungsi pencocokan | Lulus (unit test) |
| U-03 | F02 | Pencocokan barcode tidak terdaftar | Barang tidak dibuat otomatis; hasil menunjukkan tidak ditemukan | Lulus (unit test) |
| U-04 | F03/FR-03 | Penjualan tunai beberapa item | Total Rp134.000 dan kembalian Rp66.000 | Lulus |
| U-05 | FR-03 | Perubahan stok setelah penjualan | Stok batch berkurang sesuai jumlah transaksi | Lulus |
| U-06 | BR-03 | Urutan pengambilan batch | Batch dengan kedaluwarsa lebih dekat dipakai lebih dahulu | Lulus |
| U-07 | BR-02 | Harga manual | Harga master tidak berubah | Lulus |
| U-08 | Tabel 4.10 | Kasir mencoba mengubah harga melalui API | Server memberi HTTP 403 | Lulus |
| U-09 | F19 | Pengiriman UUID transaksi yang sama | Transaksi tidak disimpan dua kali | Lulus |
| U-10 | Tabel 4.14 | Penjualan melebihi stok | Transaksi tersimpan dengan peringatan kekurangan stok | Lulus |
| U-11 | F06/FR-06 | Penerimaan kredit | Batch stok dan hutang pemasok terbentuk | Lulus |
| U-12 | BR-11 | Item bertipe jasa | Tidak mengubah stok berdasarkan logika aplikasi | Lulus (logika) |
| U-13 | Tabel 4.10 | Kasir mencoba penerimaan/menambah pemasok | Kedua API memberi HTTP 403 | Lulus |
| U-14 | FR-17/F08 | Pemeriksaan log aktivitas | Aksi login, jual, penerimaan, dan pemasok tercatat | Lulus |

### Batasan bukti iterasi 1

- Uji kamera barcode nyata pada HP belum dilakukan; fungsi pencocokan barcode
  telah diuji terpisah.
- Pemasangan PWA dan responsivitas pada perangkat nyata belum dibuktikan.
- Uji hitungan di atas tidak menggantikan acceptance testing pengguna.

## 3. Pengujian otomatis dan build

Tanggal pemeriksaan: 2026-11-29.

| ID | Perintah | Hasil | Status |
|---|---|---|---|
| AT-01 | `npm run test:security` | 6 file pengujian, 20 tes lulus; mencakup PIN, sesi, HMAC, peran, environment, dan validasi payload | Lulus |
| AT-02 | `npm test` | 16 file pengujian, 76 tes lulus | Lulus |
| AT-03 | `npm run build` | Build Next.js berhasil; pemeriksaan TypeScript selesai; menghasilkan 42 rute | Lulus |
| AT-04 | `npm run security:check` | Tidak menemukan pola kredensial database atau nilai `SESSION_SECRET` pada file kerja; `.env.local` tidak tercatat Git | Lulus |
| AT-05 | `npm audit --omit=dev` | 2 temuan moderate pada `uuid` melalui dependency `exceljs` | Perlu tindak lanjut |

Perbaikan dependency tidak dilakukan otomatis dengan `npm audit fix --force`
karena perintah tersebut menawarkan perubahan versi `exceljs` yang berpotensi
breaking. Tim perlu menguji opsi pembaruan sebelum menetapkan perbaikannya.

## 4. Pengujian keamanan manual

Pengujian otomatis di atas tidak membuktikan keamanan seluruh aplikasi.
Sebagian bukti manual dari U-08 dan U-13 sudah ada untuk otorisasi kasir, tetapi
skenario lain belum memiliki hasil aktual yang dicatat.

| ID | Skenario | Kriteria keberhasilan | Hasil aktual | Status |
|---|---|---|---|---|
| KS-01 | Login dengan kredensial salah atau akun nonaktif | Ditolak dan sesi tidak dibuat | `[PERLU DIISI]` | Belum diuji |
| KS-02 | Akses endpoint sensitif tanpa sesi | Server memberi HTTP 401 | `[PERLU DIISI]` | Belum diuji |
| KS-03 | Kasir mencoba aksi di luar hak akses | Server memberi HTTP 403 | U-08 dan U-13 membuktikan ubah harga, penerimaan, dan tambah pemasok; endpoint lain perlu diperiksa | Sebagian |
| KS-04 | Mengubah token sesi/cookie | Token tidak sah ditolak | Tes unit token HMAC lulus; pengujian melalui HTTP belum dicatat | Sebagian |
| KS-05 | Logout dan masa berlaku sesi | Cookie sesi berakhir/dihapus dan akses ditolak | Tes kedaluwarsa token lulus; uji alur HTTP logout belum dicatat | Sebagian |
| KS-06 | Input tidak valid: UUID, nilai negatif, enum, dan payload kasbon | Server menolak input dan data tidak berubah | Skema divalidasi pada unit test; verifikasi HTTP/database belum dicatat | Sebagian |
| KS-07 | HTTPS/TLS domain dan koneksi database produksi | Sertifikat valid dan koneksi produksi memakai TLS | `[PERLU DIISI]` | Belum diuji |
| KS-08 | Konsistensi audit trail untuk aksi mutasi | Aktor, aksi, objek, detail, dan waktu tersedia | Beberapa aksi tercatat pada U-14; cakupan semua endpoint belum diperiksa | Sebagian |
| KS-09 | Pemeriksaan dependency dan kerentanan | Temuan disimpan dan tindak lanjut ditetapkan | Audit menemukan 2 temuan moderate di dependency | Perlu tindak lanjut |

Catat tanggal, lingkungan, endpoint/fitur, langkah, status HTTP, dampak pada
database, pelaksana, dan bukti yang aman untuk dibagikan. Jangan simpan cookie,
PIN, token, atau kredensial di screenshot/log.

## 5. Acceptance testing bersama pengguna

**Status keseluruhan: belum diuji.** Pengujian ini perlu dilakukan bersama
pengguna akhir. Kriteria penerimaan ditentukan dari kebutuhan fungsional dan
alur kerja pengguna, bukan dari hasil unit test.

| ID | Peran | Skenario | Kriteria penerimaan | Hasil aktual | Status |
|---|---|---|---|---|---|
| AT-01 | Kasir | Login dengan akun sesuai peran | Login berhasil dan menu sesuai peran | `[PERLU DIISI]` | Belum diuji |
| AT-02 | Kasir | Cari/pindai barang dan lakukan penjualan tunai | Total, kembalian, dan stok sesuai transaksi | `[PERLU DIISI]` | Belum diuji |
| AT-03 | Kasir | Buat transaksi kasbon | Piutang dan jatuh tempo tercatat | `[PERLU DIISI]` | Belum diuji |
| AT-04 | Penerus Usaha | Ubah harga barang | Harga baru aktif dan riwayat harga tetap tersedia | `[PERLU DIISI]` | Belum diuji |
| AT-05 | Penerus Usaha | Catat penerimaan barang | Stok/batch dan hutang sesuai jenis penerimaan | `[PERLU DIISI]` | Belum diuji |
| AT-06 | Penerus Usaha | Batalkan transaksi dengan alasan | Transaksi tidak dihapus; status dan alasan tercatat | `[PERLU DIISI]` | Belum diuji |
| AT-07 | Pemilik | Lihat rekap/laporan dan ekspor | Data sesuai catatan dan dapat digunakan | `[PERLU DIISI]` | Belum diuji |
| AT-08 | Pemilik | Periksa riwayat aktivitas | Aksi penting dapat ditelusuri | `[PERLU DIISI]` | Belum diuji |

Informasi sesi: tanggal `[PERLU DIISI]`; peserta/peran `[PERLU DIISI]`;
versi build `[PERLU DIISI]`; perangkat/browser `[PERLU DIISI]`.

## 6. Usability testing dan SUS

**Status keseluruhan: belum diuji.** Jangan mengisi skor atau menyatakan target
tercapai sebelum peserta mengerjakan tugas dan mengisi kuesioner.

Tugas yang disarankan:

1. login sesuai peran;
2. mencari barang dan menyelesaikan penjualan tunai;
3. membuat transaksi kasbon;
4. membuka laporan atau riwayat sesuai peran;
5. kembali ke dasbor dan keluar.

| ID | Indikator | Cara pencatatan | Hasil |
|---|---|---|---|
| US-01 | Kemudahan login | Selesai tanpa bantuan/catatan kesulitan | `[PERLU DIISI]` |
| US-02 | Kemudahan menyelesaikan penjualan | Waktu, jumlah kesalahan, bantuan | `[PERLU DIISI]` |
| US-03 | Kejelasan total dan kembalian | Pengguna menjelaskan hasil dengan benar | `[PERLU DIISI]` |
| US-04 | Kejelasan pesan validasi | Pengguna memahami cara memperbaiki input | `[PERLU DIISI]` |
| US-05 | Kemudahan navigasi | Langkah dan kesalahan navigasi | `[PERLU DIISI]` |
| US-06 | Skor SUS | Jawaban peserta dan perhitungan skor | `[PERLU DIISI]` |

Jumlah peserta, profil peran, tanggal, skor SUS rata-rata, dan temuan:
`[PERLU DIISI]`. Target SUS ≥68 adalah target pengujian, bukan hasil aktual.

## 7. Cross-device testing

**Status keseluruhan: belum diuji pada beberapa perangkat nyata.** Lengkapi
matriks berikut dari perangkat yang memang dipakai karyawan.

| ID | Merek/model HP | Versi Android | Resolusi | Browser | Build | Hasil/bukti |
|---|---|---|---|---|---|---|
| CD-01 | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` |
| CD-02 | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` | `[PERLU DIISI]` |

Periksa login, navigasi, pencarian/barcode dan fallback, penjualan, kasbon,
PWA, serta penggunaan pada sinyal lemah. Catat tampilan responsif, teks
terpotong, ukuran tombol, fungsi kamera, navigasi, dan kesesuaian data. Tambah
baris untuk semua perangkat yang benar-benar diuji.

## 8. Backup dan pemulihan

- Perintah yang dicoba: `npm run backup:database`.
- Status: belum berhasil pada 2026-11-29.
- Penyebab: `pg_dump` tidak tersedia pada PATH mesin pengujian.
- Tidak ada file backup yang diklaim berhasil.

Setelah PostgreSQL Client Tools tersedia:

1. jalankan `npm run backup:database`;
2. pastikan file `.dump` dan manifest terbentuk serta ukurannya bukan nol;
3. pulihkan ke database pengujian yang terpisah;
4. bandingkan transaksi, stok, akun, dan tabel penting;
5. catat hasil, waktu, pelaksana, jadwal backup, dan retensi.

Jadwal backup, retensi, lokasi penyimpanan eksternal, penanggung jawab, dan
hasil pemulihan masih `[PERLU DIISI]`.

## 9. Cara memperbarui rekap ini

Untuk setiap pengujian baru, isi hanya setelah langkah dijalankan. Catat tanggal,
build, lingkungan, perangkat/pengguna, hasil aktual, status, dan tindak lanjut.
Simpan screenshot atau log tambahan tanpa data pribadi/kredensial pada folder
bukti iterasi. Jangan mengubah status `Belum diuji` menjadi `Lulus` berdasarkan
rencana atau hasil pengujian kode yang berbeda.
