# Panduan Lengkap Pengguna — POS Mismada Farm

**Isi dokumen ini:** (1) daftar akun & PIN tiap peran yang **sudah diverifikasi langsung ke basis data**, (2) matriks hak akses nyata, (3) cara masuk, (4) arahan pemakaian **setiap fitur/layar**, (5) alur kerja harian per peran, dan (6) **skenario & hasil uji QA tiap fitur** (minimal 2 skenario per fitur).

- Tanggal verifikasi: **2026-12-13**
- Sumber kebenaran: kode aplikasi ([seed.ts](file:///d:/projekan/POS%20mismada%20farm/scripts/seed.ts), [navigasi.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/navigasi.ts), halaman tiap fitur) dan basis data PostgreSQL yang berjalan.
- Prototipe untuk uji coba. **Ganti semua PIN sebelum dipakai di toko nyata.**

---

## 1. Daftar Akun & PIN (sudah diverifikasi)

Ketiga akun di bawah sudah **dicek langsung ke basis data**: akun ada, **aktif**, perannya benar, dan PIN-nya cocok.

| No | Username | Nama tampil di layar | Peran | PIN |
|---|---|---|---|---|
| 1 | `pemilik` | Pemilik Toko | **Pemilik** | **123456** |
| 2 | `penerus` | Penerus Usaha | **Penerus Usaha** | **123456** |
| 3 | `kasir` | Kasir Toko | **Kasir** | **123456** |

**Hasil verifikasi (2026-12-13):**

```
pemilik : peran=pemilik        aktif=true  · PIN 123456 → COCOK
penerus : peran=penerus_usaha  aktif=true  · PIN 123456 → COCOK
kasir   : peran=kasir          aktif=true  · PIN 123456 → COCOK
```

**Catatan penting untuk demo/laporan:**

- Nama akun "Penerus Usaha" = **Bu Santi** (penerus usaha) pada narasi proposal.
- Login memakai **pilih akun → masukkan PIN 6 angka** (tidak ada kolom username yang diketik; akun dipilih dari daftar).
- PIN disimpan sebagai hash (bcrypt), bukan teks biasa, sehingga PIN tidak bisa dibaca dari basis data — hanya dicek kecocokannya (itulah yang diverifikasi di atas).
- Akun dibuat oleh perintah `npm run seed`. Perintah itu **tidak menimpa** akun yang sudah ada, jadi jika PIN pernah diubah, seed tidak mengembalikannya ke `123456`.

---

## 2. Matriks Hak Akses (sudah disamakan dengan Tabel 4.10)

Keterangan: **V** = bisa membuka dan memakai penuh, **L** = hanya melihat (tombol aksi disembunyikan), **–** = tidak bisa membuka.

Hak akses kini diatur oleh **satu peta izin terpusat** ([izin.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/auth/izin.ts)) dengan **dua tingkat per sumber daya: "lihat" dan "ubah"**. Peta yang sama dipakai **dua lapisan** sekaligus:

- **Sisi server:** setiap endpoint memanggil `requireIzin(sumber, "lihat"|"ubah")` ([rbac.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/auth/rbac.ts)); permintaan yang tidak berhak ditolak **HTTP 403**.
- **Sisi UI:** menu di sidebar/dasbor mengikuti peta izin ([navigasi.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/navigasi.ts)), dan di dalam halaman **tombol aksi disembunyikan** bila peran hanya berhak "lihat".

| Fitur / Layar | Pemilik | Kasir | Penerus Usaha |
|---|:--:|:--:|:--:|
| Dasbor (`/dashboard`) | V | V | V |
| Jual Barang (`/jual`) | L | V | V |
| Riwayat Transaksi (`/transaksi`) | L | L | V |
| – Batalkan transaksi (BR-13) | – | – | V |
| Cek Stok & Barang (`/barang`) | V | V | V |
| – Tambah/ubah master barang & barcode | V | – | L |
| – Ubah harga barang | V | – | L |
| Kasbon & pelunasan (`/kasbon`) | L | V | V |
| Retur pelanggan (`/retur`) | L | V | V |
| Retur ke pemasok (`/retur`, jenis Pemasok) | L | – | V |
| Hitung Stok / opname (`/opname`) | – | – | V |
| – Setujui penyesuaian stok | – | – | V |
| Penerimaan Barang (`/penerimaan`) | L | V | V |
| Titip Jual (`/titip`) | L | V | V |
| Daftar Belanja (`/belanja`) | L | L | L |
| Rekap Kas Harian (`/rekap`) | L | V | V |
| Keuangan: Pengeluaran (`/keuangan`) | L | V | V |
| Keuangan: Hutang Pemasok (`/keuangan`) | L | – | V |
| Laporan laba-rugi (`/laporan`) | V | – | V |
| Ekspor laporan PDF/Excel/CSV (`/laporan`) | V | – | V |
| Notifikasi (`/notifikasi`) | L | L | L |
| Kelola Pengguna & hak akses (`/pengguna`) | V | – | – |
| Riwayat Aktivitas (`/log`) | V | – | – |

### 2.1 Kesesuaian dengan Tabel 4.10 proposal

Seluruh butir yang dahulu berbeda **sudah disamakan** dengan Tabel 4.10 lewat peta izin terpusat. Ringkasan per butir:

| Butir | Menurut Tabel 4.10 | Kondisi aplikasi sekarang |
|---|---|---|
| Penerimaan barang | Kasir = V | **Kasir = V** (menu tampil, server mengizinkan `PENERIMAAN "ubah"`) |
| Titip jual | Kasir = V | **Kasir = V** |
| Pengeluaran | Kasir = V | **Kasir = V** (tab Pengeluaran di `/keuangan` tampil; tab Hutang Pemasok disembunyikan) |
| Riwayat aktivitas | Penerus = L | **Penerus tidak boleh** — sesuai keputusan: hanya Pemilik (V) |
| Tambah/ubah master barang | Pemilik = V | **Pemilik = V** (tombol Tambah/Ubah Barang tampil; barcode & data barang dikelola Pemilik) |
| Ubah harga barang | Pemilik = V | **Pemilik = V** (Penerus Usaha hanya memantau; Kasir ditolak 403) |
| Stok opname & persetujuannya | Penerus = V | **Hanya Penerus = V** (Pemilik tidak boleh membuka) |
| Pembatalan transaksi | Penerus = V | **Sudah ada** (`/transaksi`, hanya Penerus) |
| Kelola pengguna & hak akses | Pemilik = V | **Sudah ada** (`/pengguna`, hanya Pemilik) |
| Sifat "L (hanya melihat)" | Dipakai di banyak sel | **Sudah dibedakan**: peran "lihat" hanya membaca; tombol aksi disembunyikan, dan server menolak aksi "ubah" dengan 403 |

> **Catatan pembeda peran (sesuai proposal):** Kasir fokus **pencatatan harian** (V) tanpa hak master, harga, opname, pembatalan, laporan, ekspor, riwayat, dan kelola pengguna. **Pemilik** berperan **pengawas sekaligus pengelola data barang**: "lihat" pada aktivitas operasional, penuh (V) pada dasbor/laporan/ekspor/kelola pengguna/riwayat aktivitas **serta master barang & harga**, tetapi tetap **tidak** boleh opname dan pembatalan. Penerus Usaha memegang **operasional terluas** (V), kecuali kelola pengguna, riwayat aktivitas, dan master/harga (kini hanya memantau).

### 2.2 Bukti uji hak akses (hasil nyata, 2026-12-13)

Hak akses diuji otomatis **dua lapisan** (server & UI) dengan **satu peta izin yang sama**. Hasil: **23 berkas uji, 307 tes LULUS**, dan **`npm run build` sukses (exit 0, 48 rute)**. Rincian penegakan server ([rbac.test.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/auth/rbac.test.ts)) menghitung **setiap sumber daya × peran × tingkat** (22 sumber daya × 3 peran × 2 tingkat = 132 kombinasi) — tiap sel yang diizinkan harus **berhasil** dan tiap sel terlarang harus **ditolak (403)**:

| Peran | Akses "lihat" diizinkan | Akses "lihat" ditolak | Akses "ubah" diizinkan | Akses "ubah" ditolak |
|---|:--:|:--:|:--:|:--:|
| **Pemilik** | 19 | 3 | 8 | 14 |
| **Kasir** | 11 | 11 | 9 | 13 |
| **Penerus Usaha** | 20 | 2 | 16 | 6 |

Tambahan bukti:

- **Tanpa sesi → 401** (`belum_masuk`) untuk semua endpoint.
- **Uji langsung ke endpoint** (Route Handler): `POST /api/barang` (master barang, hanya Pemilik), `POST /api/retur`, `POST /api/transaksi/[id]/batal` (pembatalan), `GET/POST /api/pengguna`, `PATCH /api/pengguna/[id]` — menolak peran tanpa hak dengan **403** dan mengizinkan peran berhak sesuai matriks.
- **Uji UI** ([navigasi.test.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/navigasi.test.ts)): daftar menu per peran sama dengan matriks di atas (Pemilik **13 menu**, Kasir **11 menu**, Penerus Usaha **13 menu** tanpa `/log` & `/pengguna`).

---

## 3. Cara Masuk (Login)

1. Buka aplikasi (contoh: `http://localhost:3000`).
2. Aplikasi menampilkan **daftar akun** (Pemilik Toko / Penerus Usaha / Kasir Toko). **Pilih akun** yang ingin dipakai.
3. Muncul papan **PIN**. Ketuk angka PIN 6 digit (tombol besar), salah tekan bisa **hapus**.
4. Tekan **Masuk**. Jika berhasil, Anda masuk ke **Dasbor**.
5. Salah akun? Tekan **Ganti akun**.

Setiap peran hanya melihat menu yang menjadi haknya di sidebar. Ingin keluar: tekan **Keluar** (di sisi kiri bawah pada desktop, ikon di kanan atas pada ponsel).

---

## 4. Cara Memakai Setiap Fitur

Menu dikelompokkan mengikuti **5 tahap alur kerja toko**: (1) Belanja & Pengadaan, (2) Terima & Tata Barang, (3) Jual & Layani, (4) Tutup Toko, (5) Laporan & Evaluasi. Selain itu ada **Dasbor** (layar utama).

**Penting:** seluruh menu dan tombol aksi mengikuti peta izin per peran (Bagian 2). Menu yang tidak menjadi hak peran **tidak tampil**. Tombol **Aksi cepat** di Dasbor (Jual Barang, Cek Stok, Kasbon, Tutup Toko) **otomatis disembunyikan** bila peran hanya berhak "lihat" pada fitur itu. Aksi berisiko ("ubah") juga **ditolak server dengan HTTP 403** bila dipaksa, walaupun tombol tak terlihat.

### 4.1 Dasbor (`/dashboard`) — semua peran

- **Tujuan:** layar pertama setelah masuk; pintasan ke tugas tersering dan daftar seluruh menu sesuai peran.
- **Cara pakai:** tekan salah satu **Aksi cepat**, atau gulir "Semua menu (sesuai tahap)" lalu pilih menu.
- Tidak ada isian; hanya navigasi.

### 4.2 Jual Barang (`/jual`) — semua peran

- **Tujuan:** mencatat penjualan (tunai atau kasbon).
- **Cara pakai:**
  1. Pilih cara memasukkan barang (tiga tab):
     - **Pindai Barcode** → tekan **Buka Kamera**, arahkan ke barcode; atau ketik/tempel kode lalu **Cari**.
     - **Favorit** → ketuk tombol besar barang yang paling sering dijual. Barang lain dicari di kolom pencarian atau
       daftar Katalog di bawahnya. Pemilik menandai favorit lewat Cek Stok & Barang → Ubah Barang.
     - **Harga Manual** → isi **Nama item**, pilih **Lini usaha**, isi **Harga (Rp)** dan **Jumlah**, lalu **Tambah ke Keranjang** (harga ini hanya untuk transaksi ini, **tidak mengubah** harga master).
  2. Di **Keranjang**: atur jumlah dengan **− / +**, ubah harga (khusus item manual), atau **Hapus**.
  3. Tekan **Bayar**.
  4. Pilih metode:
     - **Tunai** → isi **Uang diterima** (atau tekan **Uang pas**), lihat **Kembalian**, tekan **Simpan**.
     - **Kasbon** → pilih **Pelanggan** (boleh **+ Pelanggan baru**), isi **Jatuh tempo**, tekan **Simpan**.
  5. Muncul **struk**. Tekan **Transaksi Baru** untuk transaksi berikutnya.
- **Catatan:** jika jumlah melebihi stok tercatat, muncul peringatan dan tombol **Ya, lanjutkan walau stok kurang**. Bila tidak ada sinyal, transaksi disimpan di HP (**Tersimpan di HP**) dan terkirim otomatis saat kembali online.

### 4.3 Cek Stok & Barang (`/barang`) — semua peran (tambah/ubah master & harga khusus Pemilik)

- **Tujuan:** mencari barang, melihat **stok** dan **harga**; menambah barang baru; mengubah barcode/harga.
- **Cara pakai:** ketik **nama atau barcode** di kolom pencarian → lihat tabel (Nama, Lini, Stok, Harga Jual, Harga Beli).
  - **Tambah Barang** (hanya **Pemilik**): isi form (scan/isi barcode, nama, lini, tipe, satuan, harga jual/beli, stok minimum, cepat rusak) → **Simpan**. Tambah stok awal lewat menu **Penerimaan Barang**. Tombol ini **tidak tampil** bagi Kasir (dan Penerus Usaha hanya memantau).
  - **Ubah Barang & Ubah Harga** (hanya **Pemilik**): sunting data/barcode dan isi **Harga Jual**/**Harga Beli** → **Simpan**. Perubahan harga dicatat sebagai riwayat baru (BR-01).
- **Catatan:** Kasir hanya melihat **harga jual**; harga beli disembunyikan oleh server untuk Kasir. Penerus Usaha hanya memantau; Kasir tidak bisa menambah/ubah master maupun harga (server menolak 403).

### 4.4 Kasbon (`/kasbon`) — Kasir & Penerus Usaha mencatat; Pemilik melihat

- **Tujuan:** memantau kasbon pelanggan dan mencatat pelunasan.
- **Cara pakai:** pilih baris kasbon yang belum lunas → **Catat Bayar** → isi **Jumlah dibayar** (atau **Lunasi** untuk penuh) → **Simpan**.
- **Tanda berhasil:** status berubah menjadi **Sebagian** atau **Lunas**.
- **Catatan:** Pemilik hanya berhak **melihat**; tombol **Catat Bayar** tidak tampil untuk Pemilik (server pun menolak 403).

### 4.5 Retur (`/retur`) — semua peran (retur pemasok khusus Penerus Usaha)

- **Tujuan:** mencatat barang yang dikembalikan.
- **Cara pakai:**
  1. Pilih jenis: **Retur Pelanggan** atau **Retur Pemasok**. *(Kasir hanya boleh Retur Pelanggan; Pemilik hanya melihat daftar.)*
  2. Cari barang → pilih **item transaksi asal**.
  3. Isi **Jumlah** dan **Alasan retur (wajib)** → **Simpan Retur**.
  4. Riwayat retur tampil di bawah.
- **Catatan:** bentuk **Retur Pemasok** hanya muncul untuk Penerus Usaha; Pemilik hanya melihat riwayat (tanpa form).

### 4.6 Hitung Stok / Opname (`/opname`) — hanya Penerus Usaha

- **Tujuan:** mencocokkan stok fisik dengan catatan sistem; selisih harus disetujui Penerus Usaha (BR-08).
- **Cara pakai:**
  1. Cari barang → tambahkan ke daftar hitung.
  2. Isi **Stok fisik**.
  3. Bila ada selisih, isi **Alasan selisih (wajib)**.
  4. Tekan **Simpan Opname**.
  5. **Penerus Usaha** menekan **Setujui** → **Setujui & Sesuaikan Stok** agar stok sistem ikut berubah.
- **Catatan:** Pemilik & Kasir **tidak** bisa membuka layar ini (menu tidak tampil, server menolak 403).

### 4.7 Penerimaan Barang (`/penerimaan`) — Kasir & Penerus Usaha mencatat; Pemilik melihat

- **Tujuan:** mencatat barang masuk dari pemasok.
- **Cara pakai:**
  1. Pilih **Pemasok** (atau **+ Tambah pemasok baru**).
  2. Pilih jenis: **Tunai** (bayar sekarang), **Kredit** (bayar nanti → menjadi **Hutang Pemasok**), atau **Titipan** (bayar setelah laku). Bila **Kredit**, isi **Jatuh tempo**.
  3. Cari barang → isi **Jumlah**, **Harga beli**, **Kedaluwarsa**.
  4. Tekan **Simpan Penerimaan**.
- **Catatan:** Pemilik hanya **melihat** riwayat penerimaan; form input tidak tampil untuk Pemilik.

### 4.8 Titip Jual (`/titip`) — Kasir, Pemilik, Penerus Usaha (melihat)

- **Tujuan:** memantau barang titipan pemasok: berapa yang laku dan kewajiban bayarnya.
- **Cara pakai:** hanya melihat daftar (progress barang laku & kewajiban). Pembayarannya lewat menu **Keuangan → Hutang Pemasok** (khusus Penerus Usaha).

### 4.9 Daftar Belanja (`/belanja`) — semua peran

- **Tujuan:** daftar barang yang stoknya **mencapai/ di bawah minimum** sebagai bantuan belanja ulang.
- **Cara pakai:** hanya melihat daftar (badge "kurang X satuan").

### 4.10 Rekap Kas Harian (`/rekap`) — Kasir & Penerus Usaha menutup; Pemilik melihat

- **Tujuan:** tutup toko: membandingkan uang fisik dengan kas seharusnya, lalu mengunci hari itu.
- **Cara pakai:**
  1. **Langkah 1:** isi **Kas awal**.
  2. Lihat **Kas seharusnya** = kas awal + penjualan tunai + pelunasan kasbon − pengeluaran tunai − bayar hutang pemasok.
  3. **Langkah 2:** isi **Uang fisik dihitung** → lihat **Selisih**.
  4. Bila ada selisih, isi **Keterangan selisih (wajib)**.
  5. **Langkah 3:** tekan **Simpan dulu** (masih bisa diubah) atau **Simpan & Kunci** → konfirmasi **Ya, kunci sekarang**.
- **Catatan:** setelah **dikunci**, rekap hari itu **tidak bisa diubah** (BR-09). Pemilik hanya **melihat**; form isian tidak tampil untuk Pemilik.

### 4.11 Keuangan (`/keuangan`) — Kasir mencatat Pengeluaran; Penerus Usaha penuh; Pemilik melihat

- **Tujuan:** mencatat pengeluaran dan membayar hutang pemasok.
- **Cara pakai:**
  - Tab **Pengeluaran** (Kasir & Penerus Usaha bisa mencatat; Pemilik hanya melihat): pilih **Lini usaha**, isi **Kategori**, **Jumlah**, **Tanggal** (opsional) → **Simpan Pengeluaran**.
  - Tab **Hutang Pemasok** (hanya **Penerus Usaha**): pada hutang belum lunas tekan **Bayar** → isi **Jumlah bayar** (atau **Lunasi**) → **Simpan**.
- **Catatan:** untuk **Kasir**, tab **Hutang Pemasok** tidak tampil; untuk **Pemilik**, form pengeluaran & tombol Bayar tidak tampil (hanya melihat riwayat).

### 4.12 Laporan (`/laporan`) — Pemilik & Penerus Usaha

- **Tujuan:** laba-rugi per periode, per lini, dan per barang; ekspor.
- **Cara pakai:** pilih **Dari** dan **Sampai** → lihat **Omzet, Laba kotor, Pengeluaran, Laba bersih**, tabel **Laba-Rugi per Lini Usaha** dan **Margin per Barang** → tekan **Ekspor PDF** / **Ekspor Excel** / **Ekspor CSV**.

### 4.13 Notifikasi (`/notifikasi`) — semua peran

- **Tujuan:** peringatan **Stok Menipis**, **Hampir Kedaluwarsa**, dan **Kasbon Jatuh Tempo**.
- **Cara pakai:** hanya melihat (tidak ada aksi).

### 4.14 Riwayat Transaksi (`/transaksi`) — semua peran; pembatalan khusus Penerus Usaha

- **Tujuan:** melihat daftar penjualan yang sudah tercatat, dan (khusus Penerus Usaha) **membatalkan** transaksi yang salah.
- **Cara pakai (melihat):** buka menu **Riwayat Transaksi** → daftar penjualan tampil (tanggal, pelanggan, total, status).
- **Cara membatalkan (hanya Penerus Usaha, BR-13/FR-17):**
  1. Pada baris transaksi, tekan **Batalkan**. (Tombol ini **hanya tampil** untuk Penerus Usaha.)
  2. Isi **Alasan pembatalan (wajib)** → muncul dialog konfirmasi → setujui.
  3. Transaksi **tidak dihapus**, tetapi berstatus **"dibatalkan"**; **stok dikembalikan** dan **saldo kasbon dipulihkan**; transaksi **keluar dari laporan**; kejadiannya **tercatat di Riwayat Aktivitas**.
- **Aturan penting:** pembatalan **DITOLAK** bila **rekap hari itu sudah dikunci** (muncul pesan "rekap terkunci"). Buka kunci/hari lain tidak mungkin karena rekap yang terkunci bersifat final (BR-09). Pemilik & Kasir tidak boleh membatalkan (tombol tak tampil; server menolak 403).

### 4.15 Riwayat Aktivitas (`/log`) — hanya Pemilik

- **Tujuan:** catatan siapa melakukan apa dan kapan (masuk, keluar, ubah harga, penjualan, pembatalan, dsb.).
- **Cara pakai:** hanya melihat tabel (Waktu, Pengguna, Aksi, Objek, Detail); menampilkan 200 entri terbaru.
- **Catatan:** hanya **Pemilik** yang boleh membuka layar ini (sesuai peta izin; Kasir & Penerus Usaha ditolak 403).

### 4.16 Kelola Pengguna (`/pengguna`) — hanya Pemilik (UC17)

- **Tujuan:** mengelola akun pengguna: daftar akun, tambah akun, ganti peran, nonaktifkan/aktifkan, dan reset PIN.
- **Cara pakai:**
  1. Buka menu **Kelola Pengguna** (lihat daftar akun: nama, username, peran, status aktif).
  2. Tekan **Tambah Akun** → isi **Nama**, **Username**, **Peran**, dan **PIN 6 angka** → **Simpan**.
  3. Untuk mengubah: tekan akun → **Ubah** (ganti **peran**, atau **reset PIN** 6 angka) → **Simpan**.
  4. **Nonaktifkan/Aktifkan**: tekan tombol status pada akun. Akun nonaktif tidak bisa masuk.
- **Keamanan:** **PIN disimpan sebagai hash** (bcrypt), bukan teks biasa, sehingga tidak bisa dibaca dari basis data.
- **Catatan:** halaman ini **hanya untuk Pemilik**; Kasir & Penerus Usaha melihat pesan "Halaman ini hanya untuk Pemilik" dan server menolak 403.

---

## 5. Alur Kerja Harian per Peran

### 5.1 Kasir (fokus pencatatan harian)

1. Buka toko: **Dasbor** → bila perlu **Cek Stok**.
2. Melayani pelanggan: **Jual Barang** (pindai/favorit/manual) → **Bayar**.
3. Mencatat barang masuk saat ada kiriman (boleh Kasir): **Penerimaan Barang** (tunai/kredit/titipan).
4. Bila pelanggan berutang: ubah pembayaran ke **Kasbon** (pilih pelanggan + jatuh tempo).
5. Bila barang dikembalikan pelanggan: catat di **Retur** (jenis Retur Pelanggan).
6. Menagih utang pelanggan: **Kasbon → Catat Bayar**.
7. Catat pengeluaran tunai: **Keuangan → Pengeluaran**.
8. Tutup toko: **Rekap Kas Harian → Simpan & Kunci**.

**Yang tidak bisa dilakukan Kasir:** Ubah harga, Tambah/ubah master barang, Hitung Stok, Hutang Pemasok, Pembatalan transaksi, Laporan, Ekspor, Riwayat Aktivitas, Kelola pengguna.

### 5.2 Penerus Usaha (operasional terluas)

1. Terima barang dari pemasok: **Penerimaan Barang** (tunai/kredit/titipan).
2. Jaga akurasi stok: **Hitung Stok** lalu **Setujui** penyesuaian.
3. Jual & layani seperti Kasir (boleh).
4. Pantau master & harga (hanya melihat): **Cek Stok & Barang**.
5. Catat biaya & bayar hutang: **Keuangan**.
6. Betulkan transaksi salah: **Riwayat Transaksi → Batalkan** (wajib alasan; ditolak bila rekap hari itu sudah dikunci).
7. Lihat hasil: **Laporan** (+ ekspor).

**Yang tidak bisa dilakukan Penerus Usaha:** Riwayat Aktivitas, Kelola pengguna.

### 5.3 Pemilik (pengawas)

1. Pantau lewat **Dasbor** dan **Laporan** (laba-rugi & ekspor).
2. Periksa jejak aktivitas: **Riwayat Aktivitas**.
3. Awasi operasional dengan hak **melihat** pada penjualan (**Riwayat Transaksi**), penerimaan, titip jual, kasbon, retur, pengeluaran, dan rekap harian (**tanpa** tombol aksi "ubah").
4. Kelola akun staf: **Kelola Pengguna** (tambah, ganti peran, nonaktifkan, reset PIN).
5. Kelola data barang: **Cek Stok & Barang → Tambah Barang / Ubah Barang / Ubah Harga** (atur nama, barcode, satuan, lini, harga jual/beli).
6. **Yang tidak bisa dilakukan Pemilik:** Hitung Stok dan **Pembatalan transaksi** (keduanya hanya untuk Penerus Usaha).

---

## 6. Fitur Baru yang Sudah Tersedia

Dua butir proposal yang dahulu belum ada layarnya **kini sudah tersedia**:

1. **Pembatalan transaksi** (BR-13/FR-17) — layar **Riwayat Transaksi** (`/transaksi`). Hanya **Penerus Usaha** boleh membatalkan, **wajib alasan**, ada **dialog konfirmasi**, transaksi **tidak dihapus** melainkan berstatus **"dibatalkan"**, **stok dikembalikan**, **saldo kasbon dipulihkan**, **keluar dari laporan**, dan **tercatat di Riwayat Aktivitas**. Pembatalan **ditolak** bila **rekap hari itu sudah dikunci**.
2. **Kelola pengguna & hak akses** (UC17) — layar **Kelola Pengguna** (`/pengguna`), khusus **Pemilik**: daftar akun, tambah, nonaktifkan/aktifkan, ganti peran, reset PIN. **PIN 6 angka disimpan sebagai hash** (bcrypt). Akun bawaan demo juga tetap dapat dibuat lewat `npm run seed` ([seed.ts](file:///d:/projekan/POS%20mismada%20farm/scripts/seed.ts)).

---

## 7. Istilah Ringkas (Glosarium)

| Istilah | Arti sehari-hari |
|---|---|
| **Kasbon** | Barang diambil pelanggan, dibayar nanti (utang pelanggan) |
| **Pelunasan** | Membayar (sebagian/seluruh) kasbon |
| **Tunai / Kredit / Titipan** | Dibayar sekarang / dibayar nanti / dibayar setelah laku |
| **Hutang Pemasok** | Kewajiban bayar ke pemasok |
| **Hitung Stok (opname)** | Menghitung ulang stok fisik, catat bila ada selisih |
| **Rekap Kas Harian** | Tutup toko: bandingkan uang fisik dengan kas seharusnya |
| **Selisih** | Beda antara uang fisik dan kas seharusnya |
| **Lini usaha** | Kelompok usaha: Kelontong, Pupuk Subsidi, Kerupuk Kulit, Sewa Traktor, Pasca Panen |
| **Margin** | Selisih harga jual − harga beli |
| **Riwayat Aktivitas** | Catatan siapa melakukan apa dan kapan |
| **Pembatalan** | Menandai transaksi salah menjadi "dibatalkan" (bukan dihapus), mengembalikan stok & kasbon |

---

## 8. Hal yang Perlu Dikonfirmasi

1. ~~Menurut Tabel 4.10, Kasir seharusnya bisa Penerimaan/Titip jual/Pengeluaran dan Penerus bisa melihat Riwayat Aktivitas.~~ **Sudah diputuskan & dikerjakan:** aplikasi **disamakan dengan Tabel 4.10** lewat peta izin terpusat (Bagian 2). Kasir kini bisa Penerimaan, Titip jual, dan Pengeluaran; **Riwayat Aktivitas tetap hanya Pemilik** (keputusan pemilik produk).
2. ~~Pembatalan transaksi dan Kelola pengguna belum dibuat.~~ **Sudah dikerjakan:** kedua fitur kini tersedia (Bagian 4.14 & 4.16). Sisa kebutuhan nyata: **ganti semua PIN bawaan** sebelum dipakai di toko sesungguhnya (lihat Bagian 1).

---

## 9. Skenario & Hasil Uji QA per Fitur

Bagian ini membuktikan bahwa **setiap fitur sudah diuji** — meniru cara kasir/pemilik/penerus memakainya lewat permintaan nyata ke server aplikasi (bukan sekadar membaca kode). Setiap fitur diuji **minimal 2 skenario**, memuat jalur **berhasil** maupun **gagal/ditolak**.

- Tanggal uji: **2026-12-13**.
- Cara uji: *harness* black-box `.uji/qa.mjs` (Node) dijalankan dengan `node .uji/qa.mjs` terhadap server `npm run dev` di `http://localhost:3000`. Harness **masuk sebagai Pemilik, Kasir, dan Penerus Usaha** lalu memanggil endpoint seperti yang dipicu tiap tombol layar.
- Hasil ringkas: **105 skenario, 105 LULUS, 0 GAGAL**.
- Catatan: sebelum menguji "simpan lalu kunci rekap", harness mengembalikan rekap hari itu ke kondisi **belum terkunci** (rekap terkunci bersifat final per BR-09, jadi tidak bisa diubah lewat layar).

### 9.1 Rekap jumlah skenario per fitur

| Fitur | Jumlah skenario | Lulus | Gagal |
|---|:--:|:--:|:--:|
| Login & sesi (F01 / FR-01) | 5 | 5 | 0 |
| Dasbor & sesi (F12) | 3 | 3 | 0 |
| Kesehatan sistem (NFR-07) | 2 | 2 | 0 |
| Data barang (F02) | 7 | 7 | 0 |
| Ubah harga (F05) | 3 | 3 | 0 |
| Jual barang (F03) | 4 | 4 | 0 |
| Kasbon & pelunasan (F09) | 6 | 6 | 0 |
| Penerimaan barang (F06) | 6 | 6 | 0 |
| Titip jual (F17) | 4 | 4 | 0 |
| Retur (F15) | 4 | 4 | 0 |
| Hitung stok / opname (F16) | 7 | 7 | 0 |
| Keuangan – Pengeluaran (F14) | 5 | 5 | 0 |
| Keuangan – Hutang pemasok (F18) | 4 | 4 | 0 |
| Pembatalan transaksi (BR-13) | 7 | 7 | 0 |
| Rekap kas harian (F11) | 6 | 6 | 0 |
| Notifikasi (F10) | 4 | 4 | 0 |
| Laporan (F12) | 3 | 3 | 0 |
| Riwayat aktivitas (F08) | 4 | 4 | 0 |
| Daftar belanja (F20) | 4 | 4 | 0 |
| Riwayat transaksi (BR-13) | 4 | 4 | 0 |
| Kelola pengguna (UC17) | 13 | 13 | 0 |
| **TOTAL** | **105** | **105** | **0** |

### 9.2 Rincian skenario per fitur

**Login & sesi (F01 / FR-01)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-01 | Login Pemilik dengan PIN benar | 200 | 200 | LULUS |
| QA-02 | Login PIN salah | 401 | 401 | LULUS |
| QA-03 | Login tanpa memilih akun | 400 | 400 | LULUS |
| QA-06 | Daftar akun untuk layar login | 200 | 200 | LULUS |
| QA-103 | Keluar dari aplikasi (logout) | 200 ok | 200 ok | LULUS |

**Dasbor & sesi (F12)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-04 | Sesi aktif (`me`) dengan cookie, peran pemilik | 200 + peran | 200 (pemilik) | LULUS |
| QA-05 | Sesi kosong tanpa cookie | 401 | 401 | LULUS |
| QA-105 | Endpoint terproteksi tanpa sesi ditolak | 401 | 401 | LULUS |

**Kesehatan sistem (NFR-07)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-07 | Cek kesehatan sistem | 200 ok | 200 ok | LULUS |
| QA-104 | Health melaporkan database terhubung | 200 connected | 200 connected | LULUS |

**Data barang (F02)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-08 | Cari barang (100+ item) | 200 & >100 | 200 & >100 | LULUS |
| QA-09 | Kasir tidak melihat harga beli | 200 & harga beli null | 200 & null | LULUS |
| QA-10 | Penerus tambah barang DITOLAK (hanya Pemilik) | 403 | 403 | LULUS |
| QA-11 | Kasir tambah barang DITOLAK | 403 | 403 | LULUS |
| QA-12 | Pemilik tambah barang (diizinkan) | 201 | 201 | LULUS |
| QA-13 | Barcode duplikat ditolak | 409 | 409 | LULUS |
| QA-14 | Barang tanpa nama ditolak | 400 | 400 | LULUS |

**Ubah harga (F05)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-15 | Penerus ubah harga DITOLAK (hanya Pemilik) | 403 | 403 | LULUS |
| QA-16 | Pemilik ubah harga (diizinkan) | 200 | 200 | LULUS |
| QA-17 | Kasir ubah harga DITOLAK | 403 | 403 | LULUS |

**Jual barang (F03 / FR-03 / FR-05)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-18 | Kasir catat penjualan tunai | 200 | 200 | LULUS |
| QA-19 | Keranjang kosong ditolak | 400 | 400 | LULUS |
| QA-20 | Klik ganda tidak menggandakan (idempotensi) | 200 (ulangan=true) | 200 (ulangan=true) | LULUS |
| QA-21 | Jual tanpa sesi ditolak | 401 | 401 | LULUS |

**Kasbon & pelunasan (F09 / FR-07)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-22 | Tambah pelanggan | 201 | 201 | LULUS |
| QA-23 | Catat penjualan kasbon (wajib pelanggan) | 200 | 200 | LULUS |
| QA-24 | Kasbon tanpa pelanggan ditolak (BR-05) | 400 | 400 | LULUS |
| QA-25 | Daftar kasbon | 200 | 200 | LULUS |
| QA-26 | Pelunasan melebihi saldo ditolak | 400 | 400 | LULUS |
| QA-27 | Pelunasan sebagian | 200 | 200 | LULUS |

**Penerimaan barang (F06 / FR-06)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-28 | Penerus tambah pemasok | 201 | 201 | LULUS |
| QA-29 | Kasir tambah pemasok (diizinkan — sejalan Penerimaan = V untuk Kasir) | 201 | 201 | LULUS |
| QA-30 | Kasir catat penerimaan tunai | 200 | 200 | LULUS |
| QA-31 | Pemilik catat penerimaan DITOLAK (hanya lihat) | 403 | 403 | LULUS |
| QA-32 | Penerus penerimaan kredit (buat hutang) | 200 | 200 | LULUS |
| QA-33 | Penerimaan pemasok tak ada ditolak | 404 | 404 | LULUS |

**Titip jual (F17 / FR-10)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-34 | Kasir lihat titip jual | 200 | 200 | LULUS |
| QA-35 | Titip jual tanpa sesi ditolak | 401 | 401 | LULUS |
| QA-92 | Pemilik lihat titip jual | 200 | 200 | LULUS |
| QA-93 | Penerus lihat titip jual | 200 | 200 | LULUS |

**Retur (F15 / FR-09)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-36 | Daftar sumber retur pelanggan | 200 | 200 | LULUS |
| QA-37 | Retur pelanggan tanpa sumber ditolak | 400 | 400 | LULUS |
| QA-38 | Kasir retur pemasok DITOLAK | 403 | 403 | LULUS |
| QA-39 | Kasir retur pelanggan (pakai harga asal) | 201 | 201 | LULUS |

**Hitung stok / opname (F16 / FR-11 / BR-08)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-40 | Kasir buka opname DITOLAK | 403 | 403 | LULUS |
| QA-41 | Pemilik buka opname DITOLAK (hanya Penerus) | 403 | 403 | LULUS |
| QA-42 | Opname selisih tanpa alasan ditolak (BR-08) | 400 | 400 | LULUS |
| QA-43 | Penerus catat opname beralasan | 201 | 201 | LULUS |
| QA-44 | Kasir setujui opname DITOLAK | 403 | 403 | LULUS |
| QA-45 | Penerus setujui opname | 200 | 200 | LULUS |
| QA-46 | Opname tidak bisa disetujui 2x | 400 | 400 | LULUS |

**Keuangan – Pengeluaran (F14 / FR-12)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-47 | Kasir catat pengeluaran | 201 | 201 | LULUS |
| QA-48 | Pemilik catat pengeluaran DITOLAK (hanya lihat) | 403 | 403 | LULUS |
| QA-94 | Penerus catat pengeluaran | 201 | 201 | LULUS |
| QA-95 | Kasir lihat daftar pengeluaran | 200 | 200 | LULUS |
| QA-96 | Pemilik lihat daftar pengeluaran (lihat) | 200 | 200 | LULUS |

**Keuangan – Hutang pemasok (F18)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-49 | Kasir lihat hutang pemasok DITOLAK | 403 | 403 | LULUS |
| QA-50 | Pemilik lihat hutang pemasok (lihat) | 200 | 200 | LULUS |
| QA-51 | Penerus bayar hutang pemasok | 200 | 200 | LULUS |
| QA-52 | Kasir bayar hutang DITOLAK | 403 | 403 | LULUS |

**Pembatalan transaksi (BR-13 / FR-17)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-91 | Penerus batalkan transaksi sukses (stok kembali) | 200 (status "dibatalkan") | 200 ("dibatalkan") | LULUS |
| QA-72 | Pemilik batalkan DITOLAK (hanya Penerus) | 403 | 403 | LULUS |
| QA-73 | Kasir batalkan DITOLAK | 403 | 403 | LULUS |
| QA-74 | Penerus batalkan tanpa alasan ditolak | 400 | 400 | LULUS |
| QA-75 | Batalkan transaksi tak ada | 404 | 404 | LULUS |
| QA-76 | ID transaksi tidak valid ditolak | 400 | 400 | LULUS |
| QA-77 | Pembatalan DITOLAK bila rekap hari itu terkunci | 400 (rekap_terkunci) | 400 (rekap_terkunci) | LULUS |

**Rekap kas harian (F11 / FR-13 / BR-09)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-53 | Kasir lihat komponen kas | 200 | 200 | LULUS |
| QA-54 | Pemilik lihat rekap (lihat) | 200 | 200 | LULUS |
| QA-55 | Kunci rekap selisih tanpa keterangan ditolak (BR-09) | 400 | 400 | LULUS |
| QA-56 | Simpan rekap (belum kunci) | 200 | 200 | LULUS |
| QA-57 | Kunci rekap dengan keterangan | 200 (terkunci) | 200 (terkunci) | LULUS |
| QA-58 | Rekap terkunci tidak bisa diubah | 400 | 400 | LULUS |

**Notifikasi (F10 / FR-08)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-59 | Tiga jenis notifikasi (stok / kedaluwarsa / kasbon) | 200 | 200 | LULUS |
| QA-60 | Notifikasi tanpa sesi ditolak | 401 | 401 | LULUS |
| QA-97 | Pemilik lihat notifikasi | 200 | 200 | LULUS |
| QA-98 | Penerus lihat notifikasi | 200 | 200 | LULUS |

**Laporan (F12 / FR-14)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-61 | Pemilik buka laporan laba-rugi | 200 | 200 | LULUS |
| QA-62 | Kasir buka laporan DITOLAK | 403 | 403 | LULUS |
| QA-63 | Penerus buka laporan | 200 | 200 | LULUS |

**Riwayat aktivitas (F08 / FR-17)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-64 | Pemilik buka riwayat aktivitas | 200 | 200 | LULUS |
| QA-65 | Kasir buka riwayat DITOLAK | 403 | 403 | LULUS |
| QA-66 | Penerus buka riwayat DITOLAK | 403 | 403 | LULUS |
| QA-67 | Tidak ada fitur hapus riwayat | 405 | 405 | LULUS |

**Daftar belanja (F20)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-68 | Daftar belanja (stok ≤ minimum) | 200 | 200 | LULUS |
| QA-69 | Belanja tanpa sesi ditolak | 401 | 401 | LULUS |
| QA-99 | Pemilik lihat daftar belanja | 200 | 200 | LULUS |
| QA-100 | Penerus lihat daftar belanja | 200 | 200 | LULUS |

**Riwayat transaksi (BR-13)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-70 | Pemilik lihat riwayat transaksi (lihat) | 200 | 200 | LULUS |
| QA-71 | Riwayat transaksi tanpa sesi ditolak | 401 | 401 | LULUS |
| QA-101 | Kasir lihat riwayat transaksi | 200 | 200 | LULUS |
| QA-102 | Penerus lihat riwayat transaksi | 200 | 200 | LULUS |

**Kelola pengguna (UC17)**

| ID | Skenario | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|
| QA-78 | Pemilik lihat daftar akun | 200 | 200 | LULUS |
| QA-79 | Kasir lihat daftar akun DITOLAK | 403 | 403 | LULUS |
| QA-80 | Penerus lihat daftar akun DITOLAK | 403 | 403 | LULUS |
| QA-81 | Pemilik tambah akun baru | 201 | 201 | LULUS |
| QA-82 | Kasir tambah akun DITOLAK | 403 | 403 | LULUS |
| QA-83 | Username duplikat ditolak | 409 | 409 | LULUS |
| QA-84 | PIN bukan 6 angka ditolak | 400 | 400 | LULUS |
| QA-85 | Pemilik ganti peran akun | 200 | 200 | LULUS |
| QA-86 | Pemilik reset PIN akun | 200 | 200 | LULUS |
| QA-87 | Pemilik nonaktifkan akun | 200 | 200 | LULUS |
| QA-88 | Kasir ubah akun DITOLAK | 403 | 403 | LULUS |
| QA-89 | Ubah tanpa perubahan ditolak | 400 | 400 | LULUS |
| QA-90 | Ubah akun tak ada ditolak | 404 | 404 | LULUS |

### 9.3 Temuan & catatan penting dari pengujian

1. **Kasir boleh menambah pemasok (QA-28/QA-29).** Sebelum penyamaan hak akses, menambah pemasok hanya untuk Pemilik/Penerus. Kini endpoint pemasok mengikuti izin **Penerimaan = V untuk Kasir**, sehingga Kasir ikut boleh — konsisten dengan Tabel 4.10 (pemasok adalah bagian alur Penerimaan). Ini **perubahan perilaku yang disengaja**.
2. **Hak akses dua lapisan terbukti berjalan.** Semua aksi "ubah" oleh peran yang hanya berhak "lihat" ditolak **HTTP 403** di server, dan semua endpoint tanpa sesi ditolak **HTTP 401** — meskipun tombolnya disembunyikan di UI (Bagian 2).
3. **BR-09 (kunci rekap) menegakkan "final".** Setelah dikunci, rekap tidak bisa diubah (QA-58 → 400) dan **pembatalan transaksi ikut ditolak** (QA-77 → 400 `rekap_terkunci`) — sesuai keputusan pemilik produk.
4. **BR-13 (tidak menghapus transaksi).** Pembatalan mengubah status menjadi **"dibatalkan"** dan mengembalikan stok (QA-91 → 200 "dibatalkan"); tidak ada fitur hapus riwayat (QA-67 → 405).

> Catatan teknis: dahulu status "terkunci" persisten antar-run (rekap satu hari hanya satu baris), sehingga uji "simpan lalu kunci" bisa tampak gagal bila diulang di hari yang sama. Harness kini mereset rekap hari itu ke kondisi belum terkunci lebih dulu, sehingga hasil uji konsisten dan dapat diulang.
