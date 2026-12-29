# Persiapan Demo

Semua langkah di sini **mengubah atau membaca data produksi**, jadi dijalankan oleh penanggung jawab setelah setuju.
Bagian 0 **sudah dijalankan** pada 29 Desember 2026; bagian 1 s.d. 3 belum. Skripnya sudah dicoba di basis data lokal.

Perintah memakai `DATABASE_URL` dari `.env.local`. Untuk Neon, pakai alamat langsung (tanpa `-pooler`).

## 0. Urutan pemasangan versi baru (penting)

**Migrasi dulu, baru deploy.** Kode baru membaca kolom baru; bila dideploy lebih dulu, penjualan gagal. Versi lama tetap
berjalan sesudah migrasi, jadi tidak ada waktu tutup.

```powershell
npm run backup:database                                                        # 1. cadangan
npm run sql -- migrasi/2026-12-29-favorit-umum-nonaktif.sql                    # 2. coba, otomatis dibatalkan
npm run sql -- migrasi/2026-12-29-favorit-umum-nonaktif.sql --simpan           # 3. simpan
# 4. baru gabungkan cabang ke main (Vercel men-deploy sendiri)
```

Mundur: kembalikan `main` ke versi lama **dulu**, lalu jalankan berkas `.batal.sql` dengan `--simpan`.

Sampai langkah 4 selesai, pilihan lini "Umum" ikut muncul di form barang versi lama. Jangan dipakai dulu.

## 1. Barang tanpa harga (D-05, D-06)

```powershell
npm run daftar:harga-kosong      # hanya membaca
```

Hasil: `cadangan/harga-belum-lengkap.csv` (bisa dibuka di Excel), dan jumlah barang berharga Rp 0 serta berstok 0. Isi
kolom harga baru bersama pemilik, lalu masukkan lewat **Cek Stok & Barang → saring "Harga beli kosong" → Ubah Harga**,
supaya riwayat harga tercatat. Laba transaksi yang sudah lewat tidak berubah; laporan tetap menandainya.

Barang berstok 0 diisi lewat **Hitung Stok** atau **Penerimaan Barang**.

## 2. Data uji QA (D-07)

1. Lihat daftarnya. Perintah ini belum mengubah apa pun:
   ```powershell
   npm run sql -- scripts/sql/nonaktifkan-data-uji.sql
   ```
2. **Baca daftarnya.** Skrip mengenali nama berawalan `QA`, `Barang QA`, `Pemasok QA`, atau `Pelanggan QA`. Bila ada nama
   asli yang ikut, jangan lanjut.
3. Tabel kedua adalah transaksi uji. Batalkan yang tertulis "bisa dibatalkan" lewat **Riwayat Transaksi → Batalkan**, alasan
   `data uji`. Transaksi tidak pernah dihapus (BR-13).
   Lakukan **sebelum** langkah 4, karena pembatalan mengembalikan stok barangnya.
4. Nonaktifkan:
   ```powershell
   npm run sql -- scripts/sql/nonaktifkan-data-uji.sql --simpan
   ```

Data nonaktif hilang dari daftar, kasbon, hutang, notifikasi, rekap yang belum dikunci, dan laporan, tetapi tetap ada di basis data.
Untuk membalik satu data: `UPDATE barang SET aktif = TRUE WHERE id_barang = …`.

Batasnya:

- Transaksi yang rekap harinya **sudah dikunci**, atau kasbonnya **sudah dibayar**, tidak bisa dibatalkan (aturan BR-09).
  Omzetnya tetap masuk laporan tanggal itu. Untuk demo, pilih periode laporan sesudah tanggal uji.
- Pengeluaran uji hanya dikenali bila kategorinya berawalan `QA`. Yang lain catat nomornya, lalu
  `UPDATE pengeluaran SET aktif = FALSE WHERE id_pengeluaran = …`.

## 3. Mengaktifkan akun Pemilik kedua (D-03)

1. Masuk sebagai Pemilik, buka **Kelola Pengguna**.
2. Pada akun Pemilik kedua: **Ganti Peran / Reset PIN**. Pemilik akun mengetik sendiri PIN 6 angka yang baru; jangan ditulis di
   obrolan atau dokumen, dan jangan memakai PIN bawaan.
3. Tekan **Aktifkan**, pastikan perannya Pemilik.
4. Coba masuk dengan akun itu, lalu periksa **Riwayat Aktivitas**: perubahan tercatat.

## 4. Skenario demo 5 menit

Siapkan: 6 barang favorit sudah ditandai, satu barang berbarcode berstok cukup, satu pelanggan contoh, rekap hari ini
**belum dikunci**, dan pilih periode laporan yang bersih.

| Menit | Akun | Langkah | Yang ditunjukkan |
|---|---|---|---|
| 0:00 | Kasir | Masuk dengan PIN | FR-01 |
| 0:20 | Kasir | Jual: pindai satu barcode, ketuk dua tombol **Favorit**, tambah satu **Harga Manual**, Bayar tunai | Tiga jalur BR-02, kembalian |
| 1:20 | Kasir | Jual satu barang dengan **kasbon**, lalu Kasbon → Catat Bayar sebagian → Lunasi | FR-07 |
| 2:10 | Kasir | Penerimaan Barang 5 pcs, tunai | Stok bertambah, BR-01 |
| 2:40 | Pemilik | Masuk; **Hitung Stok** satu barang beda 1, isi alasan, lalu **Setujui** | FR-11; stok baru berubah setelah disetujui |
| 3:30 | Kasir atau Pemilik | Rekap Kas: isi kas fisik berselisih, tunjukkan keterangan wajib. **Simpan dulu**, jangan dikunci | BR-09 |
| 4:10 | Pemilik | Laporan per lini, lalu **Ekspor PDF** | FR-14, FR-15 |
| 4:45 | Pemilik | Riwayat Aktivitas | FR-17 |

**Berbeda dari permintaan:** brief menulis "opname oleh kasir lalu persetujuan Pemilik", sedangkan matriks final memberi Kasir **X**
untuk opname dan server membalas 403. Skenario ini mengikuti matriks. Untuk menunjukkan pencatat dan penyetuju yang berbeda,
pakai dua akun Pemilik (bagian 3).

Bila kamera bermasalah saat demo, ketik kode di kolom barcode atau pakai Favorit. Transaksi demo dibatalkan dengan
alasan `data uji` **sebelum** rekap hari itu dikunci. Pembatalan ditolak bila kasbonnya sudah dibayar, jadi kasbon demo tetap
tercatat; pakai nominal kecil.
