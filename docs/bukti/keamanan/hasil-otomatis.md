# Hasil Pemeriksaan Otomatis

## Pengujian keamanan dan validasi

- Tanggal: 2026-11-29
- Perintah: `npm run test:security`
- Status: 6 file pengujian lulus
- Jumlah: 20 pengujian lulus
- Cakupan:
  - token sesi dan kedaluwarsa;
  - tanda tangan HMAC;
  - hashing dan verifikasi PIN;
  - matriks peran;
  - validasi environment;
  - validasi UUID, harga, jumlah, kasbon, dan item manual.

## Pengujian lengkap

- Perintah: `npm test`
- Status: lulus
- Jumlah: 16 file pengujian dan 76 tes lulus.

## Build produksi

- Perintah: `npm run build`
- Status: lulus
- Next.js berhasil mengompilasi, menjalankan pemeriksaan TypeScript, dan
  menghasilkan 42 rute.

## Pemeriksaan dependency

- Perintah: `npm audit --omit=dev`
- Status: ditemukan 2 kerentanan moderate pada paket `uuid` melalui `exceljs`.
- Tindak lanjut: belum memakai perintah `npm audit fix --force` karena dapat
  mengganti versi `exceljs` secara breaking. Temuan harus ditinjau dan
  diperbaiki setelah menguji kompatibilitas versi paket.

## Pemeriksaan rahasia kerja

- Perintah: `npm run security:check`
- Status: lulus pada 2026-11-29.
- Skrip mengabaikan `.env.local`, `.env.example`, dan nilai placeholder.
- Skrip tidak menemukan pola URL database berkredensial pada file kerja dan
  tidak menemukan nilai `SESSION_SECRET` aktual.
