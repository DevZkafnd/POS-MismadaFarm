# 01 — Daftar Fitur Aneh & Kebutuhan Yatim (Fase 1)

Hasil penelusuran inventaris ([01-inventaris-fitur.csv](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-inventaris-fitur.csv))
terhadap dokumen kebutuhan (F01–F20, FR-01…FR-19, BR-01…BR-13, NFR-01…NFR-08).
Fase ini **hanya menandai**; belum ada yang dihapus. Persetujuan diminta sebelum penghapusan.

---

## A. FITUR ANEH (ada di aplikasi, tapi janggal / tidak sesuai kebutuhan)

| Kode | Temuan | Kategori | Bukti | Rekomendasi |
|---|---|---|---|---|
| **Y1** | `POST /api/barang` hanya memakai `butuhSesi()` → **kasir lolos** menambah barang lewat API (HTTP 400 validasi, bukan 403), padahal UI menyembunyikan tombolnya. Melanggar matriks hak akses (Tabel 4.10) & prinsip "server juga menolak". | **Cacat hak akses (prioritas TINGGI)** | Uji nyata: KASIR `POST /api/barang` → **400**; KASIR `POST /api/pemasok` → **403**; KASIR `GET /api/laporan` → **403** | Perbaiki (bukan dihapus): tambah `requireRole([PEMILIK, PENERUS_USAHA])`. Ditangani di Fase 2. |
| **Y2** | Istilah bercampur: **"kredit"/"titipan"** pada Penerimaan, **"Kasbon"** pada piutang, **"hutang pemasok"**, serta ejaan "utang/hutang". Sebagian istilah bersifat akuntansi. | Istilah/konsistensi (BUG-05) | `src/app/(app)/penerimaan/page.tsx:37-38`, `dashboard/page.tsx:34`, `src/lib/validasi/penerimaan.ts:8` | **Legitimasi + seragamkan**: buat glosarium baku, terapkan di semua layar/pesan/laporan/ekspor. Fase 3c. |
| **Y3** | Navigasi **tidak konsisten**: sidebar punya **14 menu**, tetapi Dasbor hanya **10 kartu**. Menu yang hilang dari Dasbor: Stok Opname, Retur, Titip Jual, Daftar Belanja. | Konsistensi tampilan | `src/app/(app)/layout.tsx:23-63` vs `dashboard/page.tsx:12-78` | **Legitimasi** lalu satukan sumber menu (satu daftar) agar tidak ada layar "hilang". Fase 3c. |
| **Y4** | Entri ganda: Dasbor punya kartu **"Ubah Harga"** (`/barang?ubah=1`) yang bertumpang dengan **"Data Barang"**. | Kenyamanan/duplikasi | `dashboard/page.tsx:64-70` | **Legitimasi** sebagai jalan pintas (boleh tetap) atau sembunyikan bila membingungkan. Fase 3c. |
| **Y5** | Tidak ada menu khusus **"Cek Stok"** untuk kasir; kasir harus lewat "Data Barang"/"Daftar Belanja". Journey menuntut kasir mudah cek stok. | Celah alur (bukan fitur baru) | Menu sidebar & Dasbor | Tambah **menu/jalan pintas "Cek Stok"** (perubahan tampilan memakai fitur yang ada). Fase 3c. |
| **Y6** | Istilah teknis/asing di UI: **"Stok Opname"**, "Data Barang". Pengguna berliterasi digital terbatas (NFR-01). | Istilah | `layout.tsx:36`, `dashboard/page.tsx:27` | Pertimbangkan label sederhana ("Hitung Stok", "Daftar Barang"). Fase 3c. |
| **Y7** | F19 (antrean sinyal lemah) hanya mencakup **penjualan**; uji mode pesawat di perangkat nyata **belum ada bukti** (`[PERLU DIISI]`). | Bukti belum lengkap | `README.md` Tabel 4.30 | Bukan yatim; jadikan uji E2E (Fase 2 butir 15) + catat butuh perangkat nyata. |

---

## B. KEBUTUHAN YATIM (ada di kebutuhan, belum ada/berfungsi)

| Kebutuhan | Status | Keterangan |
|---|---|---|
| F01–F20, FR-01…FR-19 | **Ada implementasinya** | Setiap FR punya halaman/endpoint (lihat CSV). |
| F21 (rekomendasi belanja berbasis tren) | **Sengaja tidak dikerjakan** | Sesuai Bagian 0 butir 3 (BUKAN yatim). |
| BR-11 (kuota pupuk subsidi), BR-12 (jadwal traktor, pasca panen) | **Di luar ruang lingkup** | Sesuai ARUHAN/AGENTS (BUKAN yatim). |
| Matriks hak akses server (FR-01) untuk `POST /api/barang` | **Belum sesuai** | = temuan **Y1**. |
| **BR-13 / FR-17 — Pembatalan transaksi beralasan** | **Yatim (dikonfirmasi)** | Skema DB sudah menyiapkan `status_transaksi='dibatalkan'`, `alasan_batal`, `dibatalkan_oleh` ([schema.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/db/schema.ts#L294-L310)), tetapi **tidak ada UI/endpoint** untuk memicunya. **Keputusan 2026-12-13 (pengguna): ditandai sebagai kebutuhan yatim, TIDAK diimplementasikan** — menambahkannya = fitur baru, di luar izin "tanpa menambah fitur". Aturan bisnis "transaksi tidak boleh dihapus, hanya dibatalkan dengan alasan" tetap berlaku pada level data. |

Tidak ditemukan halaman kosong, tombol tanpa fungsi, data dummy, atau halaman percobaan
(hasil pencarian `TODO/FIXME/dummy/placeholder` hanya menemukan atribut `placeholder` input yang sah).
Semua 16 halaman dapat dijangkau dari navigasi.

---

## C. Rekomendasi keputusan (menunggu persetujuan)

1. **Y1 — perbaiki** (tambahkan `requireRole` pada `POST /api/barang`) — ini **perbaikan bug hak akses**, akan dikerjakan di Fase 2. Tidak ada penghapusan.
2. **Y2–Y6 — legitimasi** melalui perbaikan tampilan/istilah di Fase 3 (tidak ada penghapusan fitur).
3. **Tidak ada fitur yang perlu dihapus.** Karena itu persetujuan penghapusan tidak menghambat lanjut ke Fase 2.
4. **BR-13/FR-17 (pembatalan transaksi beralasan) — ditandai sebagai kebutuhan yatim** (keputusan pengguna 2026-12-13). Tidak diimplementasikan sekarang; dicatat sebagai kebutuhan yang belum terlayani antarmuka.

> Bila Anda setuju, Fase 2 (verifikasi seluruh fitur) akan dilanjutkan tanpa menghapus apa pun.
