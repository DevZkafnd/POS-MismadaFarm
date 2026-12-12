# 03b — Audit Heuristik Nielsen & Beban Kognitif (Fase 3b, BASELINE)

Penilaian kondisi **sebelum perbaikan** untuk alur pada
[03-journey-ke-layar.md](file:///d:/projekan/POS%20mismada%20farm/docs/usability/03-journey-ke-layar.md).
Skala: ✔ sesuai · ⚠ sebagian · ✘ belum. Setiap butir disertai bukti dari kode.

---

## 1. Heuristik Nielsen per alur

| # | Heuristik | U1 Jual barcode | U2 Jual manual | U3 Cek stok | U4 Kasbon | U5 Penerimaan/Opname | U6 Laporan | Tutup (Rekap) |
|---|---|---|---|---|---|---|---|---|
| 1 | Visibilitas status | ⚠ | ⚠ | ✔ | ✔ | ⚠ | ✔ | ⚠ |
| 2 | Kesesuaian dengan dunia nyata | ⚠ | ✘ | ⚠ | ✔ | ✘ | ✘ | ⚠ |
| 3 | Kontrol & kebebasan (undo) | ⚠ | ⚠ | ✔ | ✔ | ⚠ | ✔ | ✘ |
| 4 | Konsistensi & standar | ✘ | ✘ | ✘ | ⚠ | ⚠ | ⚠ | ⚠ |
| 5 | Pencegahan kesalahan | ⚠ | ⚠ | ✔ | ✔ | ✔ | ✔ | ⚠ |
| 6 | Mengenali, bukan mengingat | ✘ | ⚠ | ✘ | ✔ | ✘ | ⚠ | ⚠ |
| 7 | Efisiensi & fleksibilitas | ⚠ | ⚠ | ⚠ | ⚠ | ⚠ | ✔ | ⚠ |
| 8 | Desain minimalis | ⚠ | ⚠ | ✔ | ✔ | ✘ | ⚠ | ⚠ |
| 9 | Pesan kesalahan membantu | ⚠ | ⚠ | n/a | ✔ | ✔ | ✔ | ⚠ |
| 10 | Bantuan & dokumentasi | ✘ | ✘ | ✘ | ✘ | ✘ | ✘ | ✘ |

### Bukti per butir utama

- **#1 Visibilitas status.** Tersimpan/struk memberi umpan balik jelas (✔ pada U4/U6). Namun tombol **"Simpan"** pada dialog Pembayaran nonaktif saat uang belum diisi **tanpa alasan tertulis** ([jual/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/jual/page.tsx#L944-L952)) (⚠). Rekap tidak menandai langkah dan tidak menunjukkan selisih besar secara mencolok (⚠).
- **#2 Dunia nyata.** Label **"Lini usaha (F07)"** ([jual/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/jual/page.tsx#L388)) dan istilah **"opname"**, **"kas seharusnya"**, **"margin"** adalah istilah internal/akuntansi (✘ untuk NFR-01).
- **#3 Kontrol & undo.** **"Simpan & Kunci"** rekap final dan **tanpa konfirmasi** ([rekap/page.tsx](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/rekap/page.tsx#L252)) (✘). Modal jual bisa dibatalkan (✔).
- **#4 Konsistensi.** **14 menu sidebar vs 10 kartu Dasbor**; 4 menu (Stok Opname, Retur, Titip Jual, Daftar Belanja) hanya ada di sidebar (✘). Judul halaman sebagian ber‑ikon, sebagian tidak.
- **#6 Mengenali, bukan mengingat.** **Tidak ada menu "Cek Stok"**; menu opname tersembunyi dari Dasbor → pengguna harus mengingat letaknya (✘).
- **#8 Desain minimalis (Hukum Hick).** Dasbor pemilik menampilkan **10 kartu** sekaligus (pilihan banyak) (⚠). Kasir tidak punya "3–4 tombol besar" khusus.
- **#10 Bantuan.** **Tidak ada** bantuan kontekstual/tanda tanya di layar mana pun (✘ menyeluruh).

---

## 2. Prinsip beban kognitif

| Prinsip | Kondisi baseline | Status |
|---|---|---|
| Hukum Hick (kurangi pilihan tampil) | Dasbor 10 kartu; modal jual 3 berturut (Pemindai→Bayar→Struk) | ⚠ |
| Pengungkapan bertahap ("Lainnya") | Semua menu tampil; belum ada pengelompokan | ✘ |
| Satu layar satu tujuan | Penerimaan & Opname mencampur form + riwayat dalam 1 layar | ⚠ |
| Tombol utama besar (≥48 px) | Banyak tombol `min-h-11`/`min-h-14` (≥44 px) sudah besar | ✔ (sebagian) |
| Ikon + label teks | Semua ikon disertai label | ✔ |
| Istilah sehari-hari | Banyak istilah teknis/akuntansi | ✘ |
| Nilai bawaan cerdas | Jumlah bawaan 1 (jual), lini pertama (manual) — **harga terakhir & lini terakhir belum jadi bawaan** | ⚠ |
| Pencegahan salah + undo | Validasi kuat di server; **kurang konfirmasi untuk aksi final** | ⚠ |
| Pesan kesalahan menjelaskan langkah | Pesan sudah deskriptif (mis. "Koperasi tidak boleh kosong") | ✔ |
| Empty state memberi langkah pertama | Ada empty state, sebagian belum mengarahkan langkah | ⚠ |

---

## 3. Prioritas perbaikan (hanya alur/tampilan, tanpa menambah fitur)

Diurutkan sesuai dampak pada tugas inti kasir:

| Prioritas | Perbaikan | Alur yang terdampak |
|---|---|---|
| 1 | Navigasi dikelompokkan **5 tahap journey** + **Dasbor memuat semua menu** (konsisten) | semua |
| 2 | **Layar utama kasir 3–4 tombol besar** (Jual barang, Cek stok, Kasbon, Tutup toko) | U1–U4, Tutup |
| 3 | **Alur jual barcode dipersingkat** (target ≤5 ketukan) | U1 |
| 4 | **Seragamkan istilah** + hapus kode kebutuhan bocor **"(F07)"** | U2, U5, semua |
| 5 | **Perjelas alur kasbon & pelunasan** (penanda langkah + teks bantu) | U4 |
| 6 | **Penutupan harian**: penanda langkah + **konfirmasi** "Simpan & Kunci" + sorot selisih | Tutup |
| 7 | **Bantuan kontekstual** (teks 1–2 baris di bawah judul + tanda tanya) | semua |
| 8 | **Empty state** yang mengarahkan langkah pertama | semua |

> Butir **#4 (konsistensi navigasi)** dan **#6 (mengenali)** memenuhi permintaan utama dosen
> (journey lebih intuitif, aspek kognitif). Semua perbaikan di atas bersifat **tampilan/alur** dan
> **tidak menambah fitur** di luar FR-01…FR-19.
