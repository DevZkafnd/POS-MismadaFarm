# 05 — Rencana Pendampingan: Aspek Kognitif (Knowledge) & Pembiasaan (Habit)

Tanggal: **2026-12-13** · Branch: `usability-and-verification` · Aplikasi: POS Mismada Farm

Menjawab pertanyaan dosen: *"apakah aspek kognitif (knowledge) dan pembiasaan bisa membantu?"*
Rencana ini **tidak menambah fitur aplikasi** (sesuai aturan keras #4). Materi dibuat dari tangkapan layar
nyata hasil perbaikan Fase 3d ([docs/usability/screenshots/](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots)).

> **Catatan kejujuran data.** Dokumen Fase 4 ditautkan ke temuan SUS yang **dilaporkan pada laporan skripsi**
> (skor terendah pada **Q10** "perlu belajar banyak dulu", **Q4** "perlu bantuan teknis", dan **Q9**
> "kepercayaan diri"), serta tugas **U4 kasbon pelunasan** yang masih perlu bantuan. Lembar SUS di repo
> ([lembar-sus.md](file:///d:/projekan/POS%20mismada%20farm/docs/bukti/usability/lembar-sus.md)) **masih `[PERLU DIISI]`** —
> skor SUS asli harus diambil dari pengguna nyata (lihat Fase 5 §4).

---

## a. Intervensi Kognitif (pengetahuan)

Tujuan: membangun **model mental** ("mengapa"), bukan sekadar hafal tombol — menjawab Q10 (belajar banyak dulu)
dan Q4 (butuh bantuan).

| Materi | Isi | Format | Berkas |
|---|---|---|---|
| **Kartu panduan per tugas** (U1–U6) | maks **5 langkah**, bergambar (screenshot nyata), bahasa sehari-hari, huruf besar | Markdown + **PDF A5 cetak/laminasi** | [kartu-panduan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/kartu-panduan.md) · `kartu-panduan-A5.pdf` |
| **Penjelasan "mengapa"** | alasan singkat di balik tiap langkah (mis. mengapa harga diubah lewat menu harga; mengapa pembatalan perlu alasan) | 1 kalimat per kartu | bagian "Mengapa" di [kartu-panduan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/kartu-panduan.md) |
| **Glosarium istilah baku** | 1 halaman: Kasbon, Tunai, Kredit, Titipan, Hutang pemasok, Hitung Stok, Lini usaha, Rekap, Margin | Markdown + PDF | [glosarium.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/glosarium.md) |
| **Video layar pendek** | 60–90 detik per tugas inti; ada naskah + daftar screenshot | naskah (video dibuat manusia) | [naskah-video.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/naskah-video.md) |
| **Data latihan terpisah** (opsional) | agar pengguna berlatih tanpa takut merusak data asli | **hanya rekomendasi** — belum diimplementasikan | — |

Prinsip penulisan materi: **satu kartu = satu tugas**, langkah sedikit, kata sehari-hari ("Cek Stok", bukan
"Data Barang"), dan tiap kartu menyebut **apa yang muncul bila berhasil** (mis. "muncul struk").

---

## b. Intervensi Pembiasaan (habit) — siklus pemicu → rutinitas → penguatan

**Tiga kebiasaan inti** (jadikan otomatis):

| # | Kebiasaan | Pemicu (momen harian) | Rutinitas di aplikasi | Penguatan |
|---|---|---|---|---|
| 1 | **Cek stok saat buka toko** | membuka toko / sebelum melayani | buka **Cek Stok** (Aksi cepat) | daftar stok terlihat cepat |
| 2 | **Catat saat melayani** | setiap pelanggan membayar | **Jual Barang** → Bayar (≤5 ketukan) | muncul struk + "total tersimpan" |
| 3 | **Rekap saat tutup toko** | menutup warung (jam disepakati) | **Tutup Toko** → Langkah 1-2-3 → "Simpan & Kunci" | ringkasan hari + selisih jelas |

- **Pemicu pengingat:** pengingat tutup toko pada jam yang disepakati (via **notifikasi di aplikasi** atau
  pengingat manual/WhatsApp biasa — **bukan** WhatsApp Business API, agar biaya terprediksi / NFR-06).
- **Rutinitas minimal:** cukup ketiga kebiasaan di atas; jangan menambah beban baru.
- **Penguatan (feedback cepat):** setelah menutup, tampilkan ringkasan hari (omzet, kas, selisih) dan tanda
  "catatan lengkap". *(Catatan: ringkasan harian sudah ada di layar Rekap; perbandingan dengan kemarin
  diusulkan sebagai penyempurnaan tampilan — belum diimplementasikan.)*
- **Kurangi gesekan:** nilai bawaan & jalan pintas untuk aksi berulang — jumlah bawaan 1, **"Uang pas"**,
  4 **Aksi cepat** di Dasbor, satu sumber menu per peran.

---

## c. Jadwal pendampingan bertahap (selaras Tahap 6 roadmap)

| Fase | Waktu | Cara | Pendamping |
|---|---|---|---|
| **Minggu 1 — didampingi penuh** | hari 1–7 | praktik **langsung** tugas inti (U1–U4) dengan data skala kecil; pendamping **mengamati, tidak mengambil alih** | penyusun + champion |
| **Minggu 2 — observasi jarak jauh** | hari 8–14 | pendamping hanya membantu bila **diminta**; catat tugas yang masih perlu bantuan | champion |
| **Minggu 3+ — mandiri** | hari 15+ | mandiri; **pemeriksaan singkat mingguan** (rekap & kasbon) | champion |

- **Pendampingan lebih intensif** untuk pengguna dengan **skor SUS marginal** (perkiraan: usia > 40 tahun dengan
  pengalaman smartphone singkat) — didampingi lebih lama pada U4 (kasbon).
- **Orang kunci (champion):** tunjuk **1 kasir** yang paling cepat menguasai untuk membantu rekan (mengurangi
  ketergantungan pada penyusun).

---

## d. Ukuran keberhasilan (terukur, ada sumber data)

| Indikator | Target | Sumber data |
|---|---|---|
| Tugas inti selesai **mandiri** per kasir | ≥ 90% setelah minggu 3 | pengamatan + [Riwayat Aktivitas](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/log/page.tsx) |
| **Permintaan bantuan per minggu** | turun ≤ 2 per kasir (minggu 3) | catatan pendamping |
| **Frekuensi rekap harian** (hari dengan rekap ditutup / total hari) | ≥ 80% hari buka | tabel `rekap_harian` (via layar Rekap) |
| **Sebaran pencatat per akun** (bukan hanya 1 orang) | semua akun kasir aktif mencatat | [Riwayat Aktivitas](file:///d:/projekan/POS%20mismada%20farm/src/app/(app)/log/page.tsx) |
| **SUS ulang** | ≥ 68 (naik dari skor awal) | kuesioner SUS setelah minggu 3–4 |

---

## e. Keluaran Fase 4 (daftar berkas)

- [05-rencana-pendampingan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/05-rencana-pendampingan.md) ← dokumen ini
- [kartu-panduan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/kartu-panduan.md) (kartu U1–U6)
- `kartu-panduan-A5.pdf` — **belum dibuat**: alat konversi (`pandoc`/`wkhtmltopdf`) **tidak tersedia** di
  lingkungan ini (Arahan menulis "PDF bila alat tersedia"). Kartu siap cetak tersedia dalam Markdown
  ([kartu-panduan.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/kartu-panduan.md)); PDF dapat
  dicetak dari Markdown tersebut memakai alat mana pun saat tersedia.
- [glosarium.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/glosarium.md)
- [naskah-video.md](file:///d:/projekan/POS%20mismada%20farm/docs/pendampingan/naskah-video.md)
- Tangkapan layar materi: [docs/usability/screenshots/](file:///d:/projekan/POS%20mismada%20farm/docs/usability/screenshots) (dibuat otomatis dari aplikasi hasil perbaikan)
