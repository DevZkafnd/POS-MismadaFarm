# Arahan untuk Agentic AI: Usability, Verifikasi Fitur, dan Pendampingan (Mismada Farm)

Dokumen ini berisi tiga bagian:
1. Pembacaan catatan dosen pembimbing dan cara menjawabnya.
2. **Prompt utama** untuk agentic AI (salin seluruh blok pada Bagian B ke agen Anda).
3. Draft balasan singkat ke dosen setelah hasil agen tersedia (Bagian C).

---

## A. Pembacaan Catatan Dosen

Catatan dosen:

> "Tantangannya di usability, karena fiturnya banyak. Coba dicek lagi journey-nya apakah sudah bisa dibuat lebih intuitif? Jika sudah, paling gas lagi pendampingannya... apakah aspek kognitif (knowledge) dan pembiasaan bisa bantu."

Isi catatan dapat dipecah menjadi tiga permintaan yang harus dijawab dengan bukti:

| No. | Permintaan dosen | Bukti yang harus dihasilkan |
|---|---|---|
| 1 | Cek journey: apakah sudah intuitif walau fiturnya banyak | Peta journey ke layar, jumlah langkah/ketukan per tugas inti sebelum dan sesudah perbaikan, hasil audit heuristik |
| 2 | Jika sudah, perkuat pendampingan | Rencana pendampingan bertahap dengan jadwal, materi, dan ukuran keberhasilan |
| 3 | Apakah aspek kognitif (knowledge) dan pembiasaan membantu | Rancangan intervensi pengetahuan (apa, mengapa, bagaimana) dan pembiasaan (pemicu, rutinitas, penguatan) yang dikaitkan dengan temuan SUS (Q4 dan Q10 terendah) dan tugas yang masih perlu bantuan |

Pengamatan awal dari gambar journey map:

1. Journey memiliki lima tahap: Restock dan pengadaan, Terima dan tata dan buka toko, Layani dan terima bayar, Tutup toko, Rekap dan evaluasi. Navigasi aplikasi sebaiknya mengikuti **lima tahap ini**, bukan daftar fitur, karena itu cara pengguna berpikir dan paling mudah dikenali.
2. Kasir hanya terlibat pada sebagian tahap (terutama tahap 3 dan sebagian tahap 2 dan 4), sedangkan pengelola utama terlibat pada semua tahap. Tampilan per peran harus memperlihatkan **hanya menu yang relevan** agar beban kognitif turun.
3. Titik perasaan negatif (unhappy) terkonsentrasi pada: stok kurang saat belanja, bingung bila stok tidak jelas, kasbon telat, capek mencatat dan menghitung tiap malam, rekap memakan waktu. Titik inilah yang harus terasa paling mudah di aplikasi.
4. **Ada ketidakkonsistenan nama tokoh:** gambar memakai "Bu Ade/Pak Ade", sedangkan proposal memakai "Bu Santi". Samakan sebelum dikumpulkan (atau jelaskan bila itu persona).
5. Peluang pada gambar (O1 sampai O6 pada tiap tahap) sudah dapat dijadikan **daftar periksa** apakah fitur benar-benar menjawab setiap pain point.

---

## B. PROMPT UTAMA UNTUK AGENTIC AI (salin dari sini)

```
PERAN
Kamu adalah engineer QA dan UX yang teliti untuk aplikasi POS mobile Mismada Farm
(pencatatan penjualan, stok, kasbon, retur, penerimaan barang, stok opname, laporan
laba-rugi, ekspor PDF/Excel, hak akses per peran, riwayat aktivitas). Pengguna akhir
berliterasi digital terbatas: pemilik, pengelola utama/penerus usaha, dan sekitar enam
kasir. Kamu bekerja langsung di repositori aplikasi ini.

TUJUAN
Menjawab catatan dosen pembimbing: "Tantangannya di usability karena fiturnya banyak.
Cek lagi journey-nya apakah bisa dibuat lebih intuitif. Jika sudah, perkuat
pendampingannya: apakah aspek kognitif (knowledge) dan pembiasaan bisa membantu?"
Sekaligus memastikan SEMUA fitur berfungsi dengan baik, sudah diuji, dan tidak ada
fitur yang aneh atau di luar cakupan.

ATURAN KERAS (tidak boleh dilanggar)
1. Jangan mengarang hasil. Setiap status "lulus" harus berasal dari tes yang benar-benar
   kamu jalankan, dengan bukti (log perintah, keluaran tes, atau tangkapan layar).
   Bila tidak bisa dijalankan, tulis "tidak dapat diuji" beserta alasannya.
2. Jangan melemahkan, menghapus, atau mem-skip tes agar lulus. Perbaiki kodenya.
3. Jangan mengubah aturan bisnis yang sudah disepakati (harga saat jual tidak berubah
   pada transaksi lama, pembatalan wajib alasan, tidak ada fitur hapus transaksi,
   hak akses per peran sesuai matriks) tanpa bertanya lebih dulu.
4. Jangan menambah fitur baru di luar daftar kebutuhan (FR-01 s.d. FR-19) kecuali
   perubahan tampilan/alur yang membuat fitur yang ada lebih mudah. Usulan fitur baru
   ditulis sebagai rekomendasi, bukan diimplementasikan.
5. Bekerja di branch baru (mis. `usability-and-verification`), commit kecil dan jelas.
   Jangan menyentuh data produksi. Gunakan data uji. Jangan menyimpan kredensial di repo.
6. Jika ada keputusan yang berisiko (hapus fitur, ubah skema database, ubah alur inti),
   berhenti dan tanyakan dengan menyertakan opsi dan rekomendasimu.
7. Semua teks antarmuka berbahasa Indonesia sehari-hari yang sederhana.

================================================================
FASE 0. PERSIAPAN DAN BASELINE
================================================================
a. Baca README, struktur proyek, skrip pada package manager, dan konfigurasi tes.
   Catat stack yang dipakai, cara menjalankan, dan cara menjalankan seluruh tes.
b. Jalankan install, lint, type-check, tes otomatis, dan build produksi.
   Simpan hasilnya sebagai baseline di `docs/testing/00-baseline.md`
   (jumlah tes, lulus/gagal, jumlah rute pada build, peringatan).
c. Jalankan aplikasi secara lokal dengan data uji (barang contoh minimal 100 item).
d. Siapkan alat uji E2E di browser (mis. Playwright) dengan viewport ponsel 360x640
   dan 390x844. Jika belum ada, pasang dan tambahkan sebagai devDependency.

================================================================
FASE 1. INVENTARIS FITUR DAN PENELUSURAN (TRACEABILITY)
================================================================
a. Buat inventaris SEMUA halaman, rute, endpoint API, komponen layar, menu, tombol,
   dan fitur yang ada di kode. Simpan sebagai `docs/testing/01-inventaris-fitur.csv`
   dengan kolom: id, nama fitur, lokasi (rute/berkas), peran yang boleh mengakses,
   terkait FR/UC/TC, status (inti / lanjutan / tidak terpetakan).
b. Cocokkan dengan dokumen kebutuhan (FR-01 s.d. FR-19, NFR-01 s.d. NFR-08, UC01 s.d.
   UC17, TC-01 s.d. TC-29). Temukan dua jenis ketidaksesuaian:
   - FITUR YATIM: ada di aplikasi tetapi tidak ada di kebutuhan, atau terasa janggal
     (menu kosong, tombol tanpa fungsi, halaman percobaan, data dummy, istilah asing).
   - KEBUTUHAN YATIM: ada di kebutuhan tetapi belum ada atau belum berfungsi.
c. Untuk setiap fitur yatim, beri rekomendasi: sembunyikan, hapus, atau legitimasi
   (tambahkan ke kebutuhan). JANGAN hapus sebelum daftar disetujui; cukup tandai.
   Sajikan daftar ini di akhir fase sebagai "Daftar Fitur Aneh".

================================================================
FASE 2. VERIFIKASI SEMUA FITUR (harus berfungsi, bukan sekadar ada)
================================================================
Untuk SETIAP fitur inti dan lanjutan, uji minimal: jalur normal, input salah/kosong,
kasus batas, dan hak akses per peran (diizinkan harus berhasil, terlarang harus ditolak).
Gabungkan tes otomatis dan uji manual terpandu di browser. Cakup khususnya:

1. Login dan hak akses: kasir, pemilik, penerus usaha. Matriks akses harus sama dengan
   Tabel 4.10. Menu yang tidak diizinkan tidak boleh tampil sama sekali.
2. Data master barang: tambah, ubah, nonaktifkan; uji dengan 100+ item; pencarian cepat.
3. Pemindaian barcode: terbaca, tidak terbaca (jalur cadangan input manual/cari nama),
   kemasan berkilap, izin kamera ditolak.
4. Penjualan: tunai, harga manual (barang tanpa barcode), jumlah desimal (sayuran),
   perubahan jumlah, pembatalan hanya dengan alasan, struk/ringkasan.
5. Kasbon dan piutang: catat, pelunasan penuh dan sebagian, saldo benar, pengingat tempo.
6. Penerimaan barang dan hutang pemasok: stok bertambah, hutang tercatat, pemeriksa kedua.
7. Retur: harga retur mengikuti harga saat jual, stok menyesuaikan.
8. Stok opname: selisih tercatat, siapa yang boleh melakukan, riwayatnya.
9. Perubahan harga: riwayat harga tercatat; transaksi lama tidak berubah.
10. Stok menipis dan notifikasi: muncul saat melewati batas minimum.
11. Penutupan harian dan rekap otomatis: angka cocok dengan transaksi; kunci rekap
    bila ada selisih kas.
12. Laporan laba-rugi per lini dan gabungan; margin per barang; barang terlaris;
    angka laporan = jumlah transaksi (uji silang dengan hitungan independen di tes).
13. Ekspor PDF dan Excel: berkas terbuka, kolom tanggal benar (TC-23 sebelumnya gagal
    pada format kolom tanggal Excel), angka sama dengan layar.
14. Riwayat aktivitas: setiap transaksi memuat akun dan waktu; tidak ada fitur hapus.
15. Keandalan: sinyal lemah/offline (transaksi tersimpan dan tersinkron setelah sinyal
    pulih), tutup-buka aplikasi di tengah transaksi, klik ganda tombol simpan
    (tidak boleh membuat transaksi ganda), dua kasir mengubah stok bersamaan.
16. Keamanan dasar: akses langsung lewat URL/API tanpa izin harus ditolak, input
    berbahaya (injeksi, XSS) tidak merusak, audit dependency (BUG-04 sebelumnya).
17. Status bug lama: verifikasi ulang BUG-01 s.d. BUG-05 (pemindaian kemasan berkilap,
    kasir ditolak saat penerimaan barang, menu stok opname di akun pemilik,
    dependency, istilah kredit/titipan) dan catat status terbaru.

Keluaran Fase 2:
- `docs/testing/02-matriks-uji.csv`: kolom id uji, fitur, FR/UC/TC, langkah, hasil
  yang diharapkan, hasil aktual, status (lulus/gagal/tidak dapat diuji), bukti (path),
  peran, perangkat/viewport, tanggal.
- `docs/testing/02-laporan-uji-fitur.md`: ringkasan angka (total skenario, lulus, gagal,
  persentase lulus; semua fitur inti lulus atau tidak), daftar bug beserta tingkat
  prioritas (tinggi: menghambat transaksi inti, data salah/hilang, melanggar hak akses;
  rendah: kenyamanan/tampilan).
- Perbaiki semua bug prioritas tinggi dan tambahkan tes regresi. Bug prioritas rendah
  yang tidak diperbaiki dicatat sebagai saran pengembangan lanjutan.
- Setelah perbaikan, jalankan ulang SELURUH tes dan simpan hasil akhir.

================================================================
FASE 3. AUDIT USABILITY BERDASARKAN JOURNEY
================================================================
Journey pengguna memiliki 5 tahap: (1) Restock dan pengadaan, (2) Terima, tata, dan
buka toko, (3) Layani dan terima bayar, (4) Tutup toko, (5) Rekap dan evaluasi.
Pain point utama per tahap: belanja berdasarkan daftar manual dan ingatan; stok tidak
jelas dan salah hitung saat terima barang; kasbon telat dan harga tidak seragam;
mencatat dan menghitung empat lini tiap malam; rekap memakan waktu dan margin tidak
diketahui.

a. PETA JOURNEY KE LAYAR. Buat tabel `docs/usability/03-journey-ke-layar.md`:
   untuk setiap tahap dan setiap tugas inti, tuliskan peran pelaku, layar yang dilalui
   berurutan, jumlah ketukan dari layar utama sampai tugas selesai, jumlah layar,
   jumlah isian, jumlah istilah teknis, dan potensi salah.
   Tugas inti minimal: U1 transaksi dengan pindai barcode, U2 transaksi harga manual,
   U3 cek stok, U4 catat kasbon dan pelunasan, U5 penerimaan barang dan stok opname,
   U6 laporan, ekspor, dan pembatalan transaksi dengan alasan, ditambah penutupan harian.
   Ukur kondisi SEBELUM perubahan (baseline) sebelum memperbaiki apa pun.

b. KELUARAN AUDIT. Nilai setiap alur dengan heuristik Nielsen (visibilitas status,
   kesesuaian dengan dunia nyata, kontrol dan kebebasan/undo, konsistensi,
   pencegahan kesalahan, mengenali bukan mengingat, efisiensi, desain minimalis,
   pesan kesalahan yang membantu, bantuan), dan prinsip beban kognitif:
   - Hukum Hick: kurangi jumlah pilihan yang tampil sekaligus.
   - Pengungkapan bertahap: fitur lanjutan disembunyikan di balik "Lainnya".
   - Satu layar satu tujuan; tombol utama jelas dan besar (target sentuh minimal 48 px).
   - Ikon selalu disertai label teks; istilah sehari-hari (bukan istilah akuntansi).
   - Nilai bawaan yang cerdas (jumlah 1, harga terakhir, lini usaha terakhir).
   - Pencegahan salah (konfirmasi hanya untuk aksi berisiko; batalkan/undo mudah).
   - Pesan kesalahan menjelaskan apa yang terjadi dan apa yang harus dilakukan.
   - Keadaan kosong (empty state) memberi petunjuk langkah pertama.

c. PERBAIKAN YANG DIPRIORITASKAN (hanya perubahan alur/tampilan, tanpa menambah fitur):
   1. Navigasi berbasis peran: kasir hanya melihat menu yang ia butuhkan (Jual, Cek
      Stok, Kasbon, Riwayat), pengelola melihat semuanya, dikelompokkan mengikuti
      lima tahap journey (Belanja, Terima Barang, Jual, Tutup Toko, Laporan).
   2. Layar utama kasir berupa 3 sampai 4 tombol besar untuk tugas yang paling sering.
   3. Alur jual: targetkan transaksi barcode selesai dalam jumlah ketukan sesedikit
      mungkin (tetapkan target dan ukur; contoh target: 5 ketukan atau kurang dari
      layar utama sampai tersimpan).
   4. Penyeragaman istilah di seluruh aplikasi (BUG-05: kredit/titipan). Buat satu
      daftar istilah baku dan terapkan di semua layar, pesan, laporan, dan ekspor.
   5. Alur kasbon: perjelas langkah pelunasan (kendala nyata pada pengujian).
   6. Penutupan harian: satu layar berurutan dengan penanda langkah dan indikator
      selisih kas yang mudah dipahami.
   7. Bantuan kontekstual di tempat (teks pendek di bawah judul layar, ikon tanda
      tanya yang membuka 2 sampai 3 kalimat), bukan manual panjang.
   8. Jangan ada layar atau menu yang tidak dipakai peran tersebut.

d. UKUR ULANG setelah perbaikan dengan metode sama. Simpan perbandingan
   sebelum/sesudah di `docs/usability/04-hasil-perbaikan.md` (ketukan, layar, isian,
   waktu penyelesaian simulasi, jumlah istilah teknis) dan tangkapan layar sebelum/sesudah
   di `docs/usability/screenshots/`. Pastikan SEMUA tes Fase 2 dijalankan ulang dan lulus.

e. Jawab terus terang: apakah journey kini sudah cukup intuitif? Gunakan kriteria
   terukur (mis. tugas inti kasir dapat diselesaikan tanpa membaca panduan dan dengan
   ketukan sesuai target). Bila belum, sebutkan bagian mana yang masih berat dan
   usulkan langkah berikutnya.

================================================================
FASE 4. PENDAMPINGAN: ASPEK KOGNITIF (KNOWLEDGE) DAN PEMBIASAAN
================================================================
Dosen bertanya apakah aspek kognitif (pengetahuan) dan pembiasaan bisa membantu.
Rancang rencana pendampingan yang konkret dan terukur, dikaitkan dengan data:
- SUS: skor terendah pada Q10 (perlu belajar banyak dahulu) dan Q4 (perlu bantuan
  teknis), serta Q9 (kepercayaan diri).
- Skenario tugas: kasbon pelunasan (U4) masih perlu bantuan pada sebagian kasir.
- Kelompok pengguna yang skornya marginal: usia di atas 40 tahun dengan pengalaman
  smartphone singkat.

a. INTERVENSI KOGNITIF (pengetahuan). Susun, tanpa menambah fitur aplikasi:
   - Kartu panduan satu halaman per tugas inti (U1 sampai U6), langkah bergambar
     (gunakan tangkapan layar nyata dari aplikasi hasil perbaikan), maksimal 5 langkah
     per kartu, bahasa sehari-hari, ukuran huruf besar, siap cetak A5 dan dilaminasi.
   - Penjelasan "mengapa" singkat per tugas (mis. mengapa harga harus diubah lewat menu
     harga, mengapa pembatalan perlu alasan) agar pengguna membangun model mental,
     bukan sekadar menghafal tombol.
   - Glosarium istilah baku satu halaman (selaras dengan daftar istilah di Fase 3).
   - Video layar pendek (maksimal 60 sampai 90 detik) per tugas inti: sertakan naskah
     dan daftar tangkapan layar; pembuatan video dilakukan manusia.
   - Opsional dan hanya sebagai rekomendasi: data latihan terpisah agar pengguna
     bisa mencoba tanpa takut merusak data asli (jangan diimplementasikan tanpa izin).

b. INTERVENSI PEMBIASAAN (habit). Rancang berdasarkan siklus pemicu, rutinitas,
   penguatan, dan kaitkan dengan ritme harian pada journey:
   - Pemicu: ikat pencatatan pada momen yang sudah ada (buka toko: cek stok;
     setiap pelanggan: catat saat melayani; tutup toko: rekap harian). Pengingat
     tutup toko pada jam yang disepakati (di aplikasi atau WhatsApp).
   - Rutinitas minimal: tetapkan "tiga kebiasaan inti" yang harus menjadi otomatis
     (catat saat melayani, cek stok saat buka, tutup rekap saat tutup).
   - Penguatan: umpan balik cepat yang memuaskan (ringkasan hari ini yang tampil
     setelah menutup, perbandingan dengan kemarin, tanda catatan lengkap).
   - Kurangi gesekan: nilai bawaan dan jalan pintas untuk aksi yang diulang.

c. JADWAL PENDAMPINGAN BERTAHAP (usulkan, sesuaikan dengan Tahap 6 roadmap):
   - Minggu 1: didampingi penuh, praktik langsung pada tugas inti dengan data nyata
     dalam skala kecil; pendamping mengamati, tidak mengambil alih.
   - Minggu 2: pendamping mengamati dari jauh dan hanya membantu bila diminta.
   - Minggu 3 dan seterusnya: mandiri, dengan pemeriksaan singkat mingguan.
   - Pendampingan lebih intensif untuk pengguna dengan skor SUS marginal.
   - Tentukan "orang kunci" (champion) di antara kasir yang dapat membantu rekan.

d. UKURAN KEBERHASILAN PENDAMPINGAN (harus bisa diukur dari data aplikasi atau
   pengamatan): persentase tugas inti yang diselesaikan mandiri per kasir, jumlah
   permintaan bantuan per minggu, frekuensi pencatatan harian (hari dengan rekap
   ditutup / total hari), sebaran pencatat per akun dari riwayat aktivitas, dan
   pengukuran ulang SUS setelah beberapa minggu. Tetapkan target numerik dan sumber datanya.

e. Keluaran: `docs/pendampingan/05-rencana-pendampingan.md`, kartu panduan dalam
   format yang dapat dicetak (Markdown dan PDF bila alat tersedia), naskah video,
   glosarium. Tangkapan layar untuk materi diambil otomatis dari aplikasi hasil perbaikan.

================================================================
FASE 5. LAPORAN BUKTI UNTUK DOSEN
================================================================
Hasilkan `docs/06-ringkasan-untuk-dosen.md` maksimal dua halaman berisi:
1. Jawaban atas "apakah journey sudah lebih intuitif": angka sebelum/sesudah
   (ketukan, layar, istilah teknis) per tugas inti, dan kesimpulan jujur.
2. Ringkasan verifikasi fitur: jumlah skenario, lulus, gagal, bug yang diperbaiki,
   fitur aneh yang ditemukan dan keputusannya.
3. Rencana pendampingan: kognitif dan pembiasaan, jadwal, ukuran keberhasilan.
4. Daftar hal yang MASIH belum dapat dibuktikan oleh agen (butuh pengguna nyata),
   mis. skor SUS asli, wawancara, pengukuran baseline di lapangan.
Jangan memakai angka perkiraan sebagai hasil; tandai jelas mana yang terukur dan
mana yang rencana.

DEFINISI SELESAI
- Semua tes otomatis lulus dan build produksi sukses; hasilnya tersimpan.
- Setiap fitur pada inventaris punya status uji dan bukti; tidak ada fitur inti gagal.
- Daftar Fitur Aneh telah diserahkan dan keputusan diminta dariku sebelum penghapusan.
- Perbandingan usability sebelum/sesudah tersedia dengan angka terukur.
- Rencana pendampingan, kartu panduan, dan ringkasan dosen tersedia.
- Laporan akhir berisi daftar perubahan (commit) dan hal yang butuh keputusanku.

Mulai dari Fase 0. Setelah Fase 1 selesai, tampilkan Daftar Fitur Aneh dan hasil
inventaris, lalu tunggu persetujuan sebelum menghapus apa pun. Pada akhir setiap fase,
laporkan ringkasan hasil dan temuan sebelum lanjut.
```

---

## C. Draft Balasan Singkat ke Dosen (isi angka setelah agen selesai)

> Selamat siang Pak, terima kasih arahannya. Kami sudah menelusuri ulang journey ke layar aplikasi. Navigasi kami susun mengikuti lima tahap journey (belanja, terima barang, jual, tutup toko, laporan) dan menu per peran disederhanakan, sehingga kasir hanya melihat menu yang dipakainya. Jumlah ketukan untuk tugas inti kasir turun dari **[X]** menjadi **[Y]** ketukan, dan istilah teknis dari **[A]** menjadi **[B]**. Seluruh fitur juga sudah diuji ulang (**[N]** skenario, **[M]** lulus) dan fitur yang tidak sesuai kebutuhan kami tinjau.
>
> Untuk pendampingan, kami rancang dua pendekatan sesuai saran Bapak. Aspek pengetahuan berupa kartu panduan bergambar per tugas, penjelasan alasan di balik langkah, dan glosarium istilah. Aspek pembiasaan berupa pengikatan pencatatan pada ritme harian warung (cek stok saat buka, catat saat melayani, rekap saat tutup) dengan pengingat dan umpan balik ringkasan harian. Pendampingan dilakukan bertahap selama tiga minggu dan diukur dari persentase tugas mandiri, frekuensi rekap harian, dan pengukuran ulang SUS. Pendekatan ini kami arahkan pada temuan skor terendah, yaitu kebutuhan bantuan teknis dan kebutuhan belajar di awal.
>
> Mohon arahan bila ada hal lain yang perlu kami tekankan.

---

## D. Hal yang Perlu Disesuaikan pada Laporan

1. Tambahkan subbab "Pendampingan dan Pembiasaan Pengguna" (di Tahap 6 atau VI.2) berisi rancangan kognitif dan pembiasaan pada Fase 4.
2. Ganti seluruh angka dummy pada Bab VI dengan hasil nyata dari agen dan pengujian lapangan (khususnya SUS, tugas, wawancara).
3. Samakan nama tokoh pada gambar journey dan teks proposal.
4. Perbarui Tabel 4.50 (rekap uji fungsional) dengan hasil Fase 2.
