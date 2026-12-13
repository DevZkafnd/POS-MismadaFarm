# 04 — Hasil Perbaikan Usability (Fase 3d & 3e)

Tanggal: **2026-12-13** · Branch: `usability-and-verification` · Aplikasi: POS Mismada Farm

Membandingkan kondisi **sebelum** (baseline di [03-journey-ke-layar.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/03-journey-ke-layar.md))
dengan **sesudah** perbaikan alur/tampilan Fase 3c. Perbaikan **tidak menambah fitur** di luar FR-01…FR-19,
hanya mengubah navigasi, istilah, bantuan, dan alur layar yang sudah ada.

---

## 1. Ringkasan perubahan yang diterapkan (Fase 3c)

| # | Perbaikan (rekomendasi Fase 3b) | Berkas |
|---|---|---|
| 1 | **Satu sumber menu** untuk sidebar & Dasbor, dikelompokkan **5 tahap journey** | [navigasi.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/navigasi.ts) (baru), [layout.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/layout.tsx) |
| 2 | **Aksi cepat** 4 tombol besar di Dasbor (Jual Barang, Cek Stok, Kasbon, Tutup Toko) | [dashboard/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/dashboard/page.tsx) |
| 3 | **Alur jual** dipercepat: tombol **"Uang pas"**, `autoFocus`, hint saat uang kosong, empty state mengarahkan | [jual/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/jual/page.tsx) |
| 4 | **Seragamkan istilah** & hapus kode kebutuhan bocor **"(F07)"**; judul lebih jelas | jual, barang, opname, navigasi |
| 5 | **Bantuan kontekstual**: teks 1–2 baris di bawah judul layar | jual, barang, kasbon, rekap, penerimaan |
| 6 | **Penutupan harian**: penanda **Langkah 1/2/3**, sorot selisih, **konfirmasi** "Simpan & Kunci" (BR-09) | [rekap/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/rekap/page.tsx) |
| 7 | **Jelaskan BUG-05 (kredit/titipan)** dengan kalimat sehari-hari di layar Penerimaan | [penerimaan/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/penerimaan/page.tsx) |

Tidak ada aturan bisnis yang diubah dan tidak ada fitur yang dihapus.

---

## 2. Perbandingan sebelum → sesudah (tugas inti)

**Metode.** 1 **ketukan** = 1 tap pada tombol/kartu/tab/menu dari **Dasbor** sampai tugas **selesai**
(mengetik di kolom tidak dihitung; mengetuk tombol yang membuka modal dihitung 1).
**Layar** = jumlah permukaan berbeda (halaman + modal). **Isian** = jumlah kolom yang harus diisi/dipilih.
Angka **Sebelum** dikutip dari [03-journey-ke-layar.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/03-journey-ke-layar.md);
angka **Sesudah** diukur dari kode hasil perbaikan (dan tangkapan layar pada §4).

| Tugas inti (peran) | Ketukan | Layar | Isian | Istilah teknis |
|---|---|---|---|---|
| **U1** Transaksi pindai barcode (K) | 6 → **5** ✅ target ≤5 | 5 → 5 | 1 → **0** | 2 → 2 |
| **U2** Transaksi harga manual (K) | 7 → **6** | 4 → 4 | 5 → **4** | 3 → **2** (hapus "(F07)") |
| **U3** Cek stok (K) | 2 → **1** | 2 → 2 | 1 → 1 | 2 → **1** |
| **U4** Kasbon & pelunasan (K) | 4 → 4 | 3 → 3 | 1 → 1 | 3 → 3 (teks bantu ditambah) |
| **U5a** Penerimaan barang (P/PU) | ±8 → ±8 | 2 → 2 | 6 → 6 | 6 → 6 (jenis kini dijelaskan) |
| **U5b** Stok opname (P/PU) | 5 → **3** (tak perlu hamburger; menu muncul di Dasbor) | 3 → 2 | 3 → 3 | 5 → **4** ("Stok Opname"→"Hitung Stok") |
| **U6a** Laporan & ekspor (P/PU) | 2 → 2 | 2 → 2 | 2 → 2 | ~6 → ~6 (belum disederhanakan — lihat §7) |
| **U6b** Pembatalan transaksi beralasan (P/PU) | **tidak ada** → **tidak ada** | — | — | — |
| **Tutup** Rekap kas harian (K) | 4 → 4 | 2 → 2 | 3 → 3 | ~6 → ~6, kini **berkonfirmasi** |

### Cara penurunan ketukan/istilah (dapat diperiksa)

- **U1 (6→5).** Aksi cepat **"Jual Barang"** (1) → **"Buka Kamera"** (2) → pindai → **"Bayar"** (3) →
  **"Uang pas (Rp …)"** (4, menggantikan ketukan-kolom + mengetik) → **"Simpan"** (5).
- **U2 (7→6).** Sama, satu langkah lebih sedikit karena kolom uang tidak lagi perlu disentuh.
- **U3 (2→1).** Tombol **"Cek Stok"** kini ada langsung di **Aksi cepat** (sebelumnya harus mencari kartu "Data Barang").
- **U5b (5→3).** Menu **"Hitung Stok"** kini tampil di Dasbor (tahap 2) & sidebar, sehingga tidak lagi perlu
  membuka hamburger (2 ketukan ekstra di ponsel).
- **Istilah.** "Jual"→"Jual Barang" · "Data Barang"→"Cek Stok & Barang" · "Stok Opname"→"Hitung Stok" ·
  "Lini usaha (F07)"→"Lini usaha".

### Konsistensi navigasi & Hukum Hick

| Aspek | Sebelum | Sesudah |
|---|---|---|
| Sumber menu | 2 daftar berbeda (sidebar vs Dasbor) | **1 sumber**: [navigasi.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/navigasi.ts) |
| Sidebar vs Dasbor | 14 menu vs **10 kartu** (4 menu hilang dari Dasbor) | **identik** per peran |
| Dasbor sadar peran | **Tidak** (10 kartu untuk semua peran) | **Ya** (hanya menu peran itu) |
| Menu per peran | pemilik 14 · kasir 8 | pemilik **13** · penerus **12** · kasir **7** |
| Pengelompokan | daftar datar (daftar fitur) | **5 tahap journey** (Belanja → Terima → Jual → Tutup → Laporan) |
| Aksi tersering kasir | harus mencari di daftar | **4 tombol besar** di Aksi cepat |

---

## 3. Heuristik Nielsen: sebelum → sesudah (ringkas)

Mengacu penilaian awal di [03b-audit-heuristik.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/03b-audit-heuristik.md)
(✔ sesuai · ⚠ sebagian · ✘ belum). Hanya butir yang berubah setelah perbaikan.

| Heuristik | Alur | Sebelum | Sesudah | Sebab |
|---|---|---|---|---|
| 2. Dunia nyata | U2, U5 | ✘ | ⚠→✔ | hapus "(F07)"; "Data Barang"→"Cek Stok & Barang"; "Stok Opname"→"Hitung Stok"; kredit/titipan dijelaskan |
| 4. Konsistensi | semua | ✘ | ✔ | satu sumber menu; sidebar = Dasbor; dikelompokkan per tahap |
| 6. Mengenali ≠ mengingat | U3, U5 | ✘ | ✔ | tombol "Cek Stok" & menu "Hitung Stok" tampil di Dasbor |
| 8. Desain minimalis (Hick) | Dasbor | ⚠ | ✔ | 4 Aksi cepat + menu per peran (kasir 7) alih-alih 10 kartu |
| 3. Kontrol & undo | Tutup | ✘ | ⚠ | aksi final "Simpan & Kunci" kini **berkonfirmasi** |
| 1. Visibilitas status | U1, Tutup | ⚠ | ✔ | hint "isi uang dulu / tekan Uang pas"; penanda selisih kas & langkah rekap |
| 10. Bantuan | semua | ✘ | ⚠ | bantuan kontekstual 1–2 baris di judul (belum tanya-jawab penuh) |

---

## 4. Bukti tangkapan layar (nyata dari aplikasi)

Diambil otomatis dengan **Playwright** pada ponsel **360×640** dan **390×844**
(perkakas di [playwright.config.ts](file:///d:/projekan/POS%20mismada%20farm/playwright.config.ts) +
[e2e/screenshot.spec.ts](file:///d:/projekan/POS%20mismada%20farm/e2e/screenshot.spec.ts)).
Folder: [docs/usability/screenshots/](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots) — **32 berkas**
(16 **sebelum** + 16 **sesudah**). Contoh (viewport 390×844):

| Layar | Sebelum | Sesudah |
|---|---|---|
| Dasbor kasir | [sebelum…dasbor-kasir.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-dasbor-kasir.png) | [sesudah…dasbor-kasir.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-dasbor-kasir.png) |
| Dasbor pemilik (menu per tahap) | [sebelum…dasbor-pemilik.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-dasbor-pemilik.png) | [sesudah…dasbor-pemilik.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-dasbor-pemilik.png) |
| Jual (kosong) | [sebelum…jual-kosong.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-jual-kosong.png) | [sesudah…jual-kosong.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-jual-kosong.png) |
| Dialog Pembayaran (tombol "Uang pas") | [sebelum…jual-dialog-bayar.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-jual-dialog-bayar.png) | [sesudah…jual-dialog-bayar.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-jual-dialog-bayar.png) |
| Cek stok | [sebelum…cek-stok.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-cek-stok.png) | [sesudah…cek-stok.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-cek-stok.png) |
| Rekap (langkah + konfirmasi) | [sebelum…rekap.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-rekap.png) | [sesudah…rekap.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-rekap.png) |
| Hitung stok | [sebelum…hitung-stok.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-hitung-stok.png) | [sesudah…hitung-stok.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-hitung-stok.png) |
| Kasbon | [sebelum…kasbon.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sebelum-ponsel-390x844-kasbon.png) | [sesudah…kasbon.png](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-kasbon.png) |

> **Lingkungan pengambilan bukti.** Aplikasi dijalankan `npm run dev` di `http://localhost:3000`
> (baca-saja: hanya login + navigasi; **tidak ada transaksi yang disimpan**). Kondisi "sebelum" direkam dengan
> menyimpan sementara perubahan Fase 3c, menjalankan skrip yang sama, lalu memulihkannya (`git stash`/`pop`).

---

## 5. Menjalankan ulang SELURUH tes Fase 2 (hasil akhir)

Semua tes Fase 2 dijalankan ulang setelah perbaikan. **Tidak ada tes yang dilemahkan/dihapus/skip.**

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Uji otomatis | `npm test` | **78 lulus / 78** (17 berkas), 0 gagal |
| Tipe | `npx tsc --noEmit` | **Bersih** (exit 0) |
| Lint | `npm run lint` | **Bersih** (exit 0) |
| Build produksi | `npm run build` | **Sukses** (exit 0), 42 rute |
| Uji HTTP Fase 2 (71 skenario) | [02-matriks-uji.csv](file:///d:/projekan/POS%20mismada%20farm/docs/testing/02-matriks-uji.csv) | **71 lulus / 0 gagal** (perubahan Fase 3c hanya menyentuh tampilan/istilah, bukan perilaku server) |
| Perkakas E2E (baru) | `npx playwright test` | **4 lulus / 4** (penangkap bukti, 2 peran × 2 viewport) |

Total: **149 skenario fitur lulus** (71 HTTP + 78 otomatis), ditambah 4 skrip bukti E2E.

---

## 6. Fase 3e — Jawaban jujur: apakah journey sudah cukup intuitif?

**Kriteria terukur yang dipakai:** (a) tugas inti kasir selesai dengan **≤5 ketukan** dari Dasbor;
(b) **tidak ada menu yang harus "dicari"** (semua tugas inti ada di Dasbor/Aksi cepat);
(c) istilah di layar memakai **bahasa sehari-hari**; (d) aksi berisiko **berkonfirmasi**.

| Kriteria | Status | Bukti |
|---|---|---|
| (a) Transaksi barcode ≤5 ketukan | **Terpenuhi** | U1 = **5** ketukan (dari 6) |
| (b) Tugas inti tidak perlu dicari | **Terpenuhi** | "Cek Stok", "Hitung Stok" kini di Dasbor; satu sumber menu |
| (c) Bahasa sehari-hari | **Sebagian** | judul & navigasi bersih; istilah laporan (Omzet/Margin/Laba) belum disederhanakan |
| (d) Konfirmasi aksi berisiko | **Terpenuhi** | "Simpan & Kunci" rekap kini berkonfirmasi |

**Kesimpulan.** Journey **sudah jauh lebih intuitif**: navigasi mengikuti 5 tahap journey (bukan daftar fitur),
Dasbor per peran dengan 4 aksi cepat, label "Cek Stok"/"Hitung Stok" muncul di tempat yang diharapkan, dan
transaksi barcode mencapai target ≤5 ketukan. **Namun belum bisa saya klaim "selesai sepenuhnya"**, karena:

1. **Istilah laporan masih teknis** (Omzet, Laba kotor/bersih, Margin) — belum disederhanakan (lihat §7).
2. **Kasbon pelunasan (U4)** ketukannya belum turun; hanya ditambah teks bantu.
3. **Waktu penyelesaian oleh manusia belum diukur** — angka di atas adalah **hitungan langkah**, bukan stopwatch
   pengguna nyata. Klaim intuitif penuh menuntut uji lapangan (di luar wewenang agen).

**Bagian yang masih berat & usulan berikutnya:** (i) sederhanakan 3–4 istilah laporan dengan penjelasan
mengambang; (ii) gabungkan langkah "pilih pelanggan" pada kasbon ke dalam satu panel agar U4 turun;
(iii) jalankan uji lapangan 3–6 kasir untuk mengukur waktu & jumlah bantuan nyata (lihat Fase 4).

---

## 7. Yang belum dikerjakan / butuh keputusan Anda

1. **Pembatalan transaksi beralasan (BR-13/FR-17)** — skema DB menyiapkan `status_transaksi='dibatalkan'`,
   `alasan_batal`, `dibatalkan_oleh`, tetapi **UI/endpoint belum ada**. Menambahnya = **fitur baru**, di luar izin
   "tanpa menambah fitur". **Keputusan pengguna (2026-12-13): ditandai sebagai kebutuhan yatim, tidak diimplementasikan**
   (lihat [01-daftar-fitur-aneh.md §B](file:///d:/projekan/POS%20mismada%20farm/docs/testing/01-daftar-fitur-aneh.md)).
2. **Istilah laporan (Omzet/Laba/Margin)** belum disederhanakan — usul: beri penjelasan mengambang, bukan ganti nama.
3. **BUG-04 (14 kerentanan dependency)** masih terbuka (lihat [02-laporan-uji-fitur.md §5](file:///d:/projekan/POS%20mismada%20farm/docs/testing/02-laporan-uji-fitur.md)).
