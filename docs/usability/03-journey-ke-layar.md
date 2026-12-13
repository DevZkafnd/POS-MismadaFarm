# 03 — Peta Journey ke Layar (Fase 3a, BASELINE / sebelum perubahan)

Tanggal pengukuran: **2026-12-13** · Branch: `usability-and-verification`
Ukuran diambil dari **kode antarmuka apa adanya** ([layout.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/layout.tsx),
[dashboard/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/dashboard/page.tsx), dan halaman tiap fitur).
**Belum ada perubahan** yang diterapkan pada tahap ini — ini kondisi awal.

Definisi ukuran:
- **Layar utama** = **Dasbor** (`/dashboard`), layar pertama setelah login.
- **Jumlah ketukan** = jumlah ketukan/klik dari Dasbor sampai tugas **selesai** (tidak termasuk mengetik isi, tetapi termasuk mengetuk kolom yang harus diisi).
- **Jumlah layar** = jumlah perukaan berbeda yang dilihat (halaman + dialog/modal).
- **Jumlah isian** = jumlah kolom yang harus diisi/dipilih pengguna.
- **Istilah teknis** = kata teknis/akuntansi/asing yang muncul di antarmuka (mis. "opname", "lini usaha", "kredit", "F07").
- Pengukuran memakai **tampilan ponsel** (target NFR-01: 360×640 / 390×844); varian desktop dicatat bila berbeda.

Peran pelaku: **K** = Kasir, **P** = Pemilik, **PU** = Penerus Usaha.

---

## 1. Ringkasan 5 tahap journey

| Tahap | Fokus | Tugas inti | Halaman terkait |
|---|---|---|---|
| 1. Restock & pengadaan | Apa yang harus dibeli | lihat Daftar Belanja | `/belanja` |
| 2. Terima, tata, buka toko | Barang masuk & akurasi | Penerimaan, Stok Opname | `/penerimaan`, `/opname` |
| 3. Layani & terima bayar | Penjualan harian | Jual (barcode/manual), Kasbon, Cek stok, Retur | `/jual`, `/kasbon`, `/barang`, `/retur` |
| 4. Tutup toko | Uang sesuai | Rekap Kas Harian | `/rekap` |
| 5. Rekap & evaluasi | Laba & laporan | Laporan, ekspor, riwayat | `/laporan`, `/log` |

---

## 2. Tabel journey per tugas inti (BASELINE)

### U1 — Transaksi dengan pindai barcode (K)

| Aspek | Nilai |
|---|---|
| Peran | Kasir |
| Layar berurutan | Dasbor → **Jual** (jalur "Pindai Barcode" aktif bawaan) → **Buka Kamera** (modal Pemindai) → pindai → item masuk keranjang → **Bayar** (modal Pembayaran, Tunai bawaan) → isi "Uang diterima" → **Simpan** → modal Struk → **Transaksi Baru** |
| Jumlah ketukan dari Dasbor | **6** |
| Jumlah layar | **5** (Dasbor, Jual, + 3 modal: Pemindai, Pembayaran, Struk) |
| Jumlah isian | **1** ("Uang diterima") |
| Istilah teknis | **2** ("Pindai Barcode", "kode barcode", "Keranjang") |
| Potensi salah | Barcode tak terbaca → pengguna tidak tahu harus pindah ke jalur Katalog/Manual; izin kamera ditolak tanpa jalan keluar jelas; tombol **Simpan** nonaktif bila uang belum diisi **tanpa penjelasan** |

### U2 — Transaksi harga manual / barang tanpa barcode (K)

| Aspek | Nilai |
|---|---|
| Peran | Kasir |
| Layar berurutan | Dasbor → **Jual** → ketuk jalur **"Harga Manual"** → isi Nama item, Lini usaha, Harga, Jumlah → **Tambah ke Keranjang** → **Bayar** → isi "Uang diterima" → **Simpan** → Struk → **Transaksi Baru** |
| Jumlah ketukan dari Dasbor | **7** |
| Jumlah layar | **4** (Dasbor, Jual, + 2 modal: Pembayaran, Struk) |
| Jumlah isian | **5** (Nama item, Lini usaha, Harga, Jumlah, Uang diterima) |
| Istilah teknis | **3** — termasuk **kode kebutuhan bocor ke UI**: label **"Lini usaha (F07)"** |
| Potensi salah | Salah pilih lini; salah satuan (satuan di-hardcode "pcs"); harga kosong/0 ditolak; **"F07" tidak dipahami** kasir |

### U3 — Cek stok (K)

| Aspek | Nilai |
|---|---|
| Peran | Kasir |
| Layar berurutan | Dasbor → kartu **"Data Barang"** → ketik di "Cari nama atau barcode…" |
| Jumlah ketukan dari Dasbor | **2** |
| Jumlah layar | **2** (Dasbor, Data Barang) |
| Jumlah isian | **1** |
| Istilah teknis | **2** ("Data Barang", "Lini") |
| Potensi salah | **Tidak ada menu "Cek Stok"** — kasir harus tahu stok ada di "Data Barang"; istilah "Data Barang" kurang menunjuk pada "stok" |

### U4 — Catat kasbon & pelunasan (K)

| Aspek | Nilai |
|---|---|
| Peran | Kasir |
| Layar berurutan (a. buat kasbon) | dari U1/U2 → modal Pembayaran → ketuk **"Kasbon"** → pilih Pelanggan (+ "Pelanggan baru" opsional) → isi Jatuh tempo → **Simpan** |
| Layar berurutan (b. catat pelunasan) | Dasbor → **"Kasbon"** → ketuk **"Catat Bayar"** (per baris) → modal: isi "Jumlah dibayar (Rp)" (ada tombol pintas **"Lunasi"**) → **Simpan** |
| Jumlah ketukan dari Dasbor | (a) ±**8** mulai dari item keranjang; (b) **4** |
| Jumlah layar | (a) 3; (b) **3** (Dasbor, Kasbon, + 1 modal) |
| Jumlah isian | (a) **2** (Pelanggan, Jatuh tempo; +2 bila pelanggan baru); (b) **1** |
| Istilah teknis | **3** ("Kasbon", "Jatuh tempo", status "Sebagian"/"Lunas") |
| Potensi salah | Kasbon wajib pelanggan & jatuh tempo (ditolak bila kosong); salah pilih pelanggan; lupa pelanggan baru dibuat di tengah transaksi |

### U5 — Penerimaan barang & stok opname (P / PU)

| Aspek | Nilai |
|---|---|
| Peran | Pemilik / Penerus Usaha |
| Layar berurutan (a. penerimaan) | Dasbor → kartu **"Penerimaan Barang"** → pilih Pemasok, jenis **Tunai/Kredit/Titipan**, (jatuh tempo bila kredit) → cari barang → per item isi Jumlah, Harga beli, Kedaluwarsa → **Simpan Penerimaan** |
| Layar berurutan (b. stok opname) | **Tidak ada kartu di Dasbor** → ketuk ikon **"Buka menu"** (hamburger) → **"Stok Opname"** → cari barang → isi "Stok fisik" → (alasan bila selisih) → **Simpan Opname**. Persetujuan (PU): **"Setujui"** → modal → **"Setujui & Sesuaikan Stok"** |
| Jumlah ketukan dari Dasbor | (a) ±**7–9**; (b) **5** di ponsel (hamburger + menu), **4** di desktop |
| Jumlah layar | (a) **2** (0 modal, form inline); (b) **2–3** (Dasbor, drawer, Opname) |
| Jumlah isian | (a) **6** (Pemasok, jenis, cari, Jumlah, Harga beli, Kedaluwarsa; +1 bila kredit, +2 bila pemasok baru); (b) **3** (cari, Stok fisik, alasan) |
| Istilah teknis | (a) **~6** ("Penerimaan", "Pemasok", "Kredit", "Titipan", "Jatuh tempo", "Kedaluwarsa", "harga beli terakhir"); (b) **~5** ("Stok Opname", "stok sistem", "stok fisik", "Selisih", "persetujuan") |
| Potensi salah | **Menu opname tersembunyi dari Dasbor & istilah "opname" asing** (Y3/Y5/Y6); lupa alasan saat selisih → ditolak; salah menandai jenis penerimaan (tunai vs kredit vs titipan) memengaruhi hutang |

### U6 — Laporan, ekspor, dan pembatalan transaksi dengan alasan (P / PU)

| Aspek | Nilai |
|---|---|
| Peran | Pemilik / Penerus Usaha |
| Layar berurutan (a. laporan & ekspor) | Dasbor → kartu **"Laporan"** → (isi "Dari"/"Sampai") → ketuk **"Ekspor PDF/Excel/CSV"** → berkas diunduh/dibagikan |
| Layar berurutan (b. **pembatalan transaksi**) | **TIDAK ADA** halaman maupun endpoint. Skema DB sudah menyiapkan `status_transaksi='dibatalkan'`, `alasan_batal`, `dibatalkan_oleh` ([schema.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/db/schema.ts#L294-L310)) tetapi **tidak ada cara memicu** dari aplikasi. |
| Jumlah ketukan dari Dasbor | (a) **2**; (b) **tidak dapat dijalankan** |
| Jumlah layar | (a) **2**; (b) — |
| Jumlah isian | (a) **2** (opsional); (b) — |
| Istilah teknis | (a) **~6** ("Omzet", "Laba kotor", "Laba bersih", "Margin", "Lini Usaha", "Terjual") |
| Potensi salah | Angka teknis akuntansi sulit dipahami pemilik awam; **pembatalan berklasifikasi BR-13/FR-17 belum tersedia** |

### Penutupan harian — Rekap Kas Harian (K)

| Aspek | Nilai |
|---|---|
| Peran | Kasir |
| Layar berurutan | Dasbor → kartu **"Rekap Kas Harian"** → isi "Kas awal", "Uang fisik dihitung", (keterangan bila selisih) → **Simpan** / **Simpan & Kunci** |
| Jumlah ketukan dari Dasbor | **4** |
| Jumlah layar | **2** |
| Jumlah isian | **3** |
| Istilah teknis | **~6** ("Rekap Kas Harian", "Kas awal", "Kas seharusnya", "Selisih", "Pelunasan kasbon", "Bayar hutang pemasok") |
| Potensi salah | Lupa keterangan saat selisih → **Simpan & Kunci** ditolak; "Simpan & Kunci" **final** (BR-09) → berisiko tertekan keliru karena tidak ada konfirmasi |

---

## 3. Temuan baseline (pain point) yang akan ditangani di Fase 3b/3c

1. **Navigasi tidak seragam.** Sidebar punya **14** menu; Dasbor hanya **10** kartu. **Tidak** muncul di Dasbor:
   **Stok Opname, Retur, Titip Jual, Daftar Belanja** (Y3). Akibatnya tugas inti U5(b) menuntut buka hamburger
   (2 ketukan ekstra di ponsel, berbeda dengan tugas lain).
2. **Kode kebutuhan bocor ke antarmuka.** Label **"Lini usaha (F07)"** pada jalur Harga Manual
   (Y2/U2) — istilah internal yang membingungkan kasir.
3. **Istilah teknis/asing & tidak baku** di banyak layar: "opname", "titipan/kredit", "lini usaha",
   "kas seharusnya", "margin" (Y2/Y6) — bertentangan dengan NFR-01 (bahasa sederhana).
4. **Tidak ada menu "Cek Stok"** untuk kasir (Y5).
5. **Aksi berisiko tanpa konfirmasi/undo.** "Simpan & Kunci" rekap (BR-09) bersifat final; penutupan
   tidak memberi langkah konfirmasi. Sebaliknya, konfirmasi sebaiknya hanya untuk aksi berisiko.
6. **Beban modal bertumpuk.** Alur jual membuka hingga **3 modal berturut-turut** (Pemindai → Pembayaran → Struk)
   dalam satu layar; pada ponsel kecil ini menambah beban kognitif.
7. **Kebutuhan yatim:** pembatalan transaksi beralasan (BR-13/FR-17) belum punya UI/endpoint.

> Catatan: temuan di atas **hanya pengukuran**. Perbaikan (tanpa menambah fitur, hanya tampilan/alur/istilah)
> dibahas pada [04-hasil-perbaikan.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/04-hasil-perbaikan.md)
> dan diukur ulang setelah diterapkan.
