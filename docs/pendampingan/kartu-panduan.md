# Kartu Panduan Pengguna — POS Mismada Farm

Satu kartu = satu tugas. Maks **5 langkah**, bahasa sehari-hari, huruf besar.
Cetak **A5**, lipat/laminasi, letakkan di dekat kasir. Gambar memakai tangkapan layar nyata
([docs/usability/screenshots/](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots)).

---

## Kartu 1 — Jual cepat pakai pindai barcode (Kasir) · target 5 ketukan

1. Di **Dasbor**, tekan tombol besar **Jual Barang**.
2. Tekan **Buka Kamera**, arahkan ke **barcode** barang.
3. Ulangi untuk barang lain (item otomatis masuk ke keranjang).
4. Tekan **Bayar** → tekan **Uang pas** (atau isi uang diterima).
5. Tekan **Simpan**. Muncul **struk**.

**Mengapa:** kamera mengisi nama & harga otomatis, jadi Anda tak perlu mengetik.
**Tanda berhasil:** muncul struk dan **kembalian** tampil.
Gambar: [Dasbor](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-dasbor-kasir.png) · [Pembayaran](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-jual-dialog-bayar.png)

---

## Kartu 2 — Jual barang tanpa barcode (Kasir)

1. Di **Dasbor**, tekan **Jual Barang**.
2. Pilih tab **Harga Manual**.
3. Isi **Nama item**, **Harga**, **Jumlah** (Lini usaha sudah terisi otomatis).
4. Tekan **Tambah ke Keranjang** → tekan **Bayar** → **Simpan**.

**Mengapa:** harga manual hanya untuk transaksi ini dan **tidak mengubah** harga master.
**Tanda berhasil:** barang muncul di keranjang, lalu muncul struk.
Gambar: [Jual Barang](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-jual-kosong.png)

---

## Kartu 3 — Cek stok barang (Kasir)

1. Di **Dasbor**, tekan **Cek Stok**.
2. Ketik **nama** atau **barcode** barang.
3. Lihat kolom **stok** dan **harga jual**.

**Mengapa:** tahu stok dulu mencegah menjual barang yang sudah habis.
**Tanda berhasil:** daftar barang muncul dengan angka stok.
Gambar: [Cek Stok & Barang](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-cek-stok.png)

---

## Kartu 4 — Catat kasbon & pelunasan (Kasir)

**A. Membuat kasbon** (dari layar Jual):
1. Tambah barang ke keranjang → tekan **Bayar**.
2. Pilih **Kasbon** → pilih **Pelanggan** (pakai **+ Pelanggan baru** bila belum ada).
3. Isi **Jatuh tempo** → tekan **Simpan**.

**B. Mencatat pelunasan:**
1. Di **Dasbor**, tekan **Kasbon**.
2. Cari baris pelanggan → tekan **Catat Bayar**.
3. Isi **Jumlah dibayar** (atau tekan **Lunasi**) → tekan **Simpan**.

**Mengapa:** kasbon dicatat per pelanggan agar saldo benar dan tidak lupa menagih.
**Tanda berhasil:** status berubah menjadi **Sebagian** atau **Lunas**.
Gambar: [Kasbon](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-kasbon.png)

---

## Kartu 5 — Terima barang & hitung stok (Pemilik / Penerus Usaha)

**A. Terima barang:**
1. Menu **Penerimaan Barang** → pilih **Pemasok**.
2. Pilih **jenis**: **Tunai** (bayar sekarang), **Kredit** (bayar nanti), atau **Titipan** (bayar setelah laku).
3. Cari barang → isi **Jumlah** & **Harga beli** → **Simpan Penerimaan**.

**B. Hitung stok (bila ada selisih):**
1. Menu **Hitung Stok** → cari barang.
2. Isi **Stok fisik** → bila ada selisih, **isi alasan**.
3. Tekan **Simpan**; **Penerus Usaha** menekan **Setujui**.

**Mengapa:** tiga jenis penerimaan menentukan apakah muncul **hutang** ke pemasok.
**Tanda berhasil:** stok bertambah di **Cek Stok**; hutang muncul di **Keuangan**.
Gambar: [Hitung Stok](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-hitung-stok.png)

---

## Kartu 6 — Lihat laporan & ekspor (Pemilik / Penerus Usaha)

1. Menu **Laporan**.
2. Isi **Dari** dan **Sampai** (boleh dikosongkan).
3. Tekan **Ekspor PDF / Excel / CSV** → berkas tersimpan/dibagikan.

**Mengapa:** laporan memakai data transaksi nyata, jadi angka selalu sama dengan catatan harian.
**Tanda berhasil:** berkas terbuka dan **kolom tanggal benar**.
Gambar: (layar Laporan diakses peran Pemilik)

---

## Kartu 7 — Tutup toko: Rekap kas harian (Kasir)

1. Menu **Tutup Toko** → **Langkah 1**: isi **Kas awal**.
2. **Langkah 2**: hitung uang fisik → isi **Uang fisik dihitung**.
3. Bila ada **selisih**, isi **keterangan** (wajib).
4. **Langkah 3**: tekan **Simpan & Kunci** → tekan **Ya, kunci sekarang**.

**Mengapa:** mengunci rekap menutup hari itu; karena itu ada konfirmasi agar tidak salah tekan.
**Tanda berhasil:** rekap **terkunci** dan angka tersimpan.
Gambar: [Rekap Kas Harian](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots/sesudah-ponsel-390x844-rekap.png)
