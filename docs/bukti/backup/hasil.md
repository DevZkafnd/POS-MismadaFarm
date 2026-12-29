# Hasil Pencadangan Database

## Pengujian otomatis pada 2026-11-29

- Perintah: `npm run backup:database`
- Status: belum lulus pada mesin pengujian
- Penyebab: program `pg_dump` belum tersedia pada PATH.
- Konfigurasi: `.env.local` berhasil dimuat oleh skrip.
- Bukti: log terminal menunjukkan `BACKUP GAGAL: pg_dump tidak tersedia atau tidak dapat dijalankan`.

Sebelum pencadangan nyata, PostgreSQL Client Tools harus dipasang pada mesin
administrator atau pipeline. Setelah `pg_dump` tersedia:

1. jalankan `npm run backup:database`;
2. verifikasi manifest JSON pada folder ini;
3. pastikan ukuran backup lebih dari nol;
4. pulihkan backup ke basis data uji;
5. bandingkan transaksi, stok, akun, dan tabel referensi;
6. catat waktu pemulihan dan hasil pada bukti ini.

Tidak ada file `.dump` palsu atau data uji yang diklaim sebagai backup nyata
dalam status saat ini.

## Pembaruan 29 Desember 2026

`pg_dump` kini ditemukan otomatis dan cadangan + pemulihan **lulus di basis data lokal** dengan data uji. Berkas
cadangan pindah ke `cadangan/` (tidak ikut git), tidak lagi ke folder bukti ini. Rincian:
`docs/operasional/backup-restore.md`. Cadangan basis data produksi masih perlu dijalankan pengelola.
