# Bukti Pengujian Keamanan

## Pengujian otomatis tersedia

| Pengujian | Perintah | Bukti |
|---|---|---|
| Unit PIN dan sesi | `npm run test:security` | Hasil Vitest dan log terminal |
| Validasi payload | `npm run test:security` | Hasil Vitest dan log terminal |
| Matriks peran | `npm run test:security` | Hasil Vitest dan log terminal |
| Pemeriksaan rahasia kerja | `npm run security:check` | Log terminal |

## Pengujian wajib dengan bukti perangkat/manual

| ID | Skenario | Langkah | Hasil yang diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| KS-01 | Login gagal | Kirim PIN salah berulang | Tidak ada sesi dan kredensial salah ditolak | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-02 | Tanpa sesi | Panggil endpoint sensitif tanpa cookie | HTTP 401 | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-03 | Eskalasi kasir | Kasir panggil ubah harga/penerimaan/opname/batal | HTTP 403 | U-08/U-13 untuk dua endpoint; lainnya `[PERLU DIISI]` | Sebagian |
| KS-04 | Sesi palsu | Ubah payload/cookie atau kirim token acak | Token ditolak | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-05 | Logout/kedaluwarsa | Logout atau tunggu masa sesi habis | Cookie dihapus/akses ditolak | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-06 | Validasi input | Kirim angka negatif, UUID salah, enum salah | HTTP 400 dan tidak ada perubahan data | Sebagian diuji otomatis; HTTP `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-07 | HTTPS/TLS | Buka domain produksi dan periksa sertifikat/koneksi DB | HTTPS/TLS aktif dan valid | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-08 | Audit | Bandingkan aksi mutasi dengan `log_aktivitas` | Aktor, aksi, objek, detail, waktu tersedia | `[PERLU DIISI]` | `[PERLU DIISI]` |
| KS-09 | Dependency/kerentanan | Jalankan audit dependency dan tinjau temuan | Temuan dicatat dan ditindaklanjuti | `[PERLU DIISI]` | `[PERLU DIISI]` |

Catatan: HTTP 403 pada U-08/U-13 merupakan bukti sebagian, bukan bukti seluruh
matriks RBAC.
