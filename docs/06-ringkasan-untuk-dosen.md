# 06 — Ringkasan untuk Dosen Pembimbing

**Aplikasi:** POS Mismada Farm · **Tanggal:** 2026-12-13 · **Branch:** `usability-and-verification`
Lampiran rinci: [Inventaris](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-inventaris-fitur.csv) ·
[Daftar Fitur Aneh](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-daftar-fitur-aneh.md) ·
[Uji Fitur](file:///d:/projekan/POS%20mismada%20farm/docs/testing/02-laporan-uji-fitur.md) ·
[Journey](file:///d:/projekan/POS%20mismada%20farm/docs/usability/03-journey-ke-layar.md) ·
[Hasil Perbaikan](file:///d:/projekan/POS%20mismada%20farm/docs/usability/04-hasil-perbaikan.md) ·
[Pendampingan](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/05-rencana-pendampingan.md)

> **Prinsip kejujuran.** Semua angka di bawah **terukur** (dihitung dari kode/tangkapan layar hasil perbaikan
> dan pengujian nyata). Yang **belum** terukur ditandai jelas pada §4 — tidak ada angka perkiraan yang
> disajikan sebagai hasil.

---

## 1. Apakah journey sudah lebih intuitif? (angka sebelum → sesudah)

Diukur per tugas inti: **ketukan** (tap dari Dasbor sampai tugas selesai), **layar**, **isian**, **istilah teknis**.

| Tugas inti (peran) | Ketukan | Layar | Isian | Istilah teknis |
|---|---|---|---|---|
| U1 Transaksi pindai barcode (Kasir) | 6 → **5** ✅ | 5 → 5 | 1 → **0** | 2 → 2 |
| U2 Transaksi harga manual (Kasir) | 7 → **6** | 4 → 4 | 5 → **4** | 3 → **2** |
| U3 Cek stok (Kasir) | 2 → **1** | 2 → 2 | 1 → 1 | 2 → **1** |
| U4 Kasbon & pelunasan (Kasir) | 4 → 4 | 3 → 3 | 1 → 1 | 3 → 3 |
| U5b Hitung stok (Pemilik/Penerus) | 5 → **3** | 3 → **2** | 3 → 3 | 5 → **4** |
| U6a Laporan & ekspor (Pemilik/Penerus) | 2 → 2 | 2 → 2 | 2 → 2 | 6 → 6 |
| Tutup: Rekap kas harian (Kasir) | 4 → 4 | 2 → 2 | 3 → 3 | 6 → 6 (kini berkonfirmasi) |

**Perubahan struktur utama:**
- Sidebar & Dasbor kini **satu sumber menu** (sebelumnya 2 daftar berbeda: 14 menu vs 10 kartu).
- Menu **sadar peran**: kasir **7** menu (dari 8), pemilik **13**, penerus **12** — kasir tak melihat menu yang bukan haknya.
- Menu dikelompokkan mengikuti **5 tahap journey** (Belanja → Terima → Jual → Tutup → Laporan), bukan daftar fitur.
- **4 Aksi cepat** besar di Dasbor (Jual Barang, Cek Stok, Kasbon, Tutup Toko).
- Istilah diseragamkan: "Data Barang" → **Cek Stok & Barang**, "Stok Opname" → **Hitung Stok**, kode bocor **"(F07)" dihapus**.

**Kesimpulan jujur.** Journey **sudah jauh lebih intuitif** — tugas tersering kasir kini ada di depan mata
(U1 mencapai target **≤5 ketukan**), dan istilah memakai bahasa sehari-hari. **Belum dapat diklaim "selesai
sepenuhnya"**, karena: (1) istilah laporan (Omzet/Laba/Margin) masih teknis; (2) U4 kasbon belum turun
ketukan; (3) angka di atas adalah **hitungan langkah**, **bukan stopwatch pengguna nyata** (lihat §4).

---

## 2. Ringkasan verifikasi fitur

| Jenis pengujian | Jumlah | Lulus | Gagal | Tidak dapat diuji |
|---|---:|---:|---:|---:|
| Skenario HTTP end-to-end (server + DB uji) | 71 | **71** | 0 | 0 |
| Uji otomatis unit/domain (Vitest, 17 berkas) | 78 | **78** | 0 | 0 |
| **Total** | **149** | **149 (100%)** | **0** | 0 |

Mutu kode pasca-perbaikan: **tsc bersih · lint bersih · build sukses (42 rute)** · 4 skrip bukti Playwright lulus.

- **Semua fitur inti F01–F20 (yang dikerjakan) & FR-01…FR-19 berfungsi** pada jalur normal, input salah, batas, dan hak akses.
- **Bug diperbaiki:** **1 prioritas tinggi — Y1.** `POST /api/barang` hanya memakai `butuhSesi()`, sehingga
  kasir bisa menambah barang lewat API meski tombolnya disembunyikan. Kini `requireRole(pemilik, penerus_usaha)`
  + tes regresi (kasir → **403**). Tidak ada aturan bisnis yang diubah.
- **Fitur aneh ditemukan:** **Y1–Y7**. Keputusan: **Y1 diperbaiki**; **Y2–Y6** diselesaikan lewat perbaikan
  tampilan/istilah (Fase 3c), **bukan dihapus**; **Y7** (uji mode pesawat) butuh perangkat nyata.
- **Tidak ada fitur yang dihapus.** Dua keluhan awal penguji terbukti **bukan bug**: "kasir ditolak saat
  penerimaan" dan "menu opname di akun pemilik" — keduanya **sesuai matriks hak akses**.
- **BUG-04 (dependency):** **sebagian diperbaiki** — `npm audit fix` (tanpa `--force`) menghapus **1 kritis
  (`cross-spawn`) & 1 rendah** → **14 → 12** (10 moderate, 2 high); tsc/lint/test/build tetap lulus. Sisa 12
  hanya dapat ditutup lewat penurunan **breaking** `exceljs` 1.7.0 → saran lanjutan (butuh keputusan tim).
  Jalur rentan (membaca arsip) **tidak dipakai** aplikasi; ekspor hanya **menulis**.

---

## 3. Rencana pendampingan: kognitif & pembiasaan

Rincian: [05-rencana-pendampingan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/05-rencana-pendampingan.md) ·
[kartu-panduan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/kartu-panduan.md) ·
[glosarium.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/glosarium.md) ·
[naskah-video.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/naskah-video.md). **Tanpa menambah fitur aplikasi.**

- **Kognitif (pengetahuan)** — menjawab skor SUS terendah (Q10 "belajar banyak dulu", Q4 "butuh bantuan teknis", Q9 "percaya diri"):
  kartu panduan 1 halaman per tugas (**maks 5 langkah, bergambar nyata**), penjelasan **"mengapa"** tiap langkah,
  **glosarium** istilah baku, dan **naskah 7 video 60–90 detik** (video direkam manusia).
- **Pembiasaan (habit)** — siklus pemicu → rutinitas → penguatan dengan **3 kebiasaan inti**:
  **cek stok saat buka · catat saat melayani · rekap saat tutup**, diikat pada ritme harian dan diberi
  pengingat tutup toko (di aplikasi) serta umpan balik ringkasan harian.
- **Jadwal 3 minggu:** Minggu 1 didampingi penuh (pendamping mengamati, tak mengambil alih) → Minggu 2 observasi
  jarak jauh → Minggu 3+ mandiri dengan pemeriksaan mingguan. Ada **1 orang kunci (champion)** di antara kasir.
- **Ukuran keberhasilan (terukur, ada sumber data):** tugas inti selesai **mandiri ≥ 90%** per kasir; permintaan
  bantuan **≤ 2/minggu**; rekap harian ditutup **≥ 80% hari buka** (tabel `rekap_harian`); sebaran pencatat per
  akun dari **Riwayat Aktivitas**; **SUS ulang ≥ 68**.

---

## 4. Hal yang MASIH belum dapat dibuktikan oleh agen (butuh pengguna/perangkat nyata)

1. **Skor SUS asli** — lembar SUS di repo masih `[PERLU DIISI]`; angka SUS harus dari kasir nyata (§3 target-nya baru rencana).
2. **Waktu penyelesaian & jumlah bantuan nyata** — belum ada stopwatch/pengamatan pengguna; angka §1 adalah hitungan langkah.
3. **Wawancara/suasana lapangan & baseline di warung asli** — belum dilakukan.
4. **Pemindaian barcode nyata** (kemasan berkilap, izin kamera ditolak) — **BUG-01**, butuh perangkat + barang fisik.
5. **Mode offline/sinyal lemah** sungguhan & **tutup–buka aplikasi** di tengah transaksi — logika lulus uji otomatis, uji perangkat belum.
6. **Pembatalan transaksi beralasan (BR-13/FR-17)** — skema DB sudah menyiapkan kolomnya, tetapi **UI/endpoint belum ada**; menambahkannya = fitur baru → **ditandai sebagai kebutuhan yatim** (keputusan 2026-12-13), belum diimplementasikan.

---

## 5. Draft balasan singkat ke dosen (angka sudah diisi)

> Selamat siang Pak, terima kasih arahannya. Kami sudah menelusuri ulang journey ke layar aplikasi. Navigasi
> kami susun mengikuti **lima tahap journey** dan menu per peran disederhanakan (**kasir 7 menu**, dari 8),
> sehingga kasir hanya melihat menu yang dipakainya. Ketukan tugas inti kasir (jual via barcode) turun dari
> **6** menjadi **5** ketukan, cek stok dari **2** menjadi **1**, dan istilah teknis diseragamkan (mis. "Stok
> Opname" → "Hitung Stok", kode bocor "(F07)" dihapus). Seluruh fitur diuji ulang (**149 skenario, 149 lulus**)
> dan satu celah hak akses prioritas tinggi kami perbaiki.
>
> Untuk pendampingan, kami rancang dua pendekatan sesuai saran Bapak. **Pengetahuan** berupa kartu panduan
> bergambar per tugas, penjelasan alasan di balik langkah, glosarium, dan naskah video pendek. **Pembiasaan**
> berupa pengikatan pencatatan pada ritme harian warung (**cek stok saat buka, catat saat melayani, rekap saat
> tutup**) dengan pengingat dan ringkasan harian. Pendampingan bertahap **3 minggu** dan diukur dari persentase
> tugas mandiri, frekuensi rekap harian, dan SUS ulang. Pendekatan ini kami arahkan pada temuan skor terendah,
> yaitu kebutuhan bantuan teknis dan kebutuhan belajar di awal.
>
> Yang belum dapat kami buktikan sendiri dan mohon arahan: skor SUS asli, waktu penyelesaian oleh kasir nyata,
> serta **pembatalan transaksi beralasan (BR-13/FR-17)** yang baru ada di basis data dan belum kami buat di
> antarmuka (kami tandai sebagai kebutuhan yang belum terlayani, menunggu arahan apakah perlu dikerjakan).

**Catatan laporan:** jangan memakai angka dummy Bab VI; gunakan angka terukur pada §1–§2 di atas, dan
tandai bagian SUS/waktu (§4) sebagai rencana sampai pengujian lapangan selesai (selaras Arahan Bagian D).
