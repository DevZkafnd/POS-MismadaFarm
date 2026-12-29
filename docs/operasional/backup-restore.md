# Cadangan dan Pemulihan Basis Data

Untuk siapa: pengelola teknis. Basis data produksi ada di Neon (PostgreSQL). Dokumen ini tidak memuat alamat atau
kata sandi apa pun, dan jangan menambahkannya.

## 1. Yang dibutuhkan

- PostgreSQL Client Tools (`pg_dump`, `pg_restore`), versinya **sama atau lebih baru** daripada server. Server produksi
  memakai versi **18**, jadi alat versi 17 ditolak.
  Skrip mencarinya di `C:\Program Files\PostgreSQL\<versi>\bin`, lalu di PATH. Lokasi lain: isi variabel `PG_BIN`.
- `.env.local` berisi `DATABASE_URL`. Untuk Neon, pakai alamat **langsung** (tanpa `-pooler`) saat mencadangkan.

## 2. Membuat cadangan (aman untuk produksi, hanya membaca)

```bash
npm run backup:database
```

Hasil: `cadangan/pos-mismada-<waktu>.dump`. Folder ini tidak ikut git karena berisi data pribadi pelanggan dan hash
PIN. Salin ke penyimpanan terpisah yang aksesnya dibatasi (mis. drive milik pemilik usaha), jangan ke grup WhatsApp.

Saran jadwal (menunggu persetujuan pemilik): seminggu sekali setelah tutup toko, sebelum setiap migrasi, simpan 4
cadangan mingguan terakhir dan 1 per bulan.

## 3. Menguji pemulihan (wajib di komputer sendiri)

Cadangan yang belum pernah dipulihkan belum terbukti berguna. Ulangi uji ini minimal sebulan sekali.

```powershell
$env:UJI_DATABASE_URL = "postgres://postgres:<sandi-lokal>@127.0.0.1:5432/postgres"
npm run restore:uji -- cadangan/pos-mismada-<waktu>.dump
```

Skrip membuat basis data **baru** `uji_restore_<angka>`, memulihkan ke sana, lalu memeriksa kelengkapan (23 tabel, 1
view, 4 trigger) dan menampilkan jumlah barang, transaksi, stok, dan log untuk dibandingkan dengan aplikasi. Alamat
selain komputer ini ditolak. Setelah selesai, hapus basis data ujinya karena berisi data asli:

```bash
dropdb -U postgres uji_restore_<angka>
```

## 4. Memulihkan produksi (hanya saat darurat, dengan persetujuan pemilik)

1. Hentikan pemakaian aplikasi; pastikan semua HP sudah daring dan antreannya terkirim.
2. Buat cadangan kondisi sekarang (bagian 2), walau datanya rusak.
3. Utamakan fitur pemulihan ke titik waktu di Neon bila kejadiannya masih dalam masa simpan paket yang dipakai: buat
   **branch baru** dari waktu sebelum kejadian.
4. Bila tidak bisa, buat basis data **kosong baru** di Neon lalu `pg_restore --no-owner --no-privileges --exit-on-error`
   dari berkas `.dump`. Jangan menimpa basis data lama.
5. Periksa jumlah barang, transaksi, dan stok; ganti `DATABASE_URL` di Vercel; deploy ulang; coba masuk.
6. Simpan basis data lama sampai pemilik memastikan datanya benar.

## 5. Bukti uji

| Tanggal | Sumber | Tujuan | Hasil |
|---|---|---|---|
| 29 Desember 2026 | PostgreSQL 17 lokal, data uji (122 barang, 1 transaksi, 11 log) | PostgreSQL 17 lokal, basis data baru | Lulus, 657 ms. Struktur 23/1/4 lengkap; jumlah barang, transaksi, nilai Rp10.000, stok 7.138, dan log sama persis |

Belum dilakukan: cadangan dari basis data **produksi**, karena tugas ini tidak menyentuh produksi.
