# Analisis dan Revisi Bab III — POS Mismada Farm

Dokumen ini disusun untuk mendukung revisi Bab III. Dokumen ini tidak mengandung klaim
hasil yang belum terbukti. Bagian yang belum dapat dipastikan ditandai
`[PERLU KONFIRMASI]`.

## 1. Status Dokumen Sumber

Pada workspace saat penyusunan tidak ditemukan berkas TA Bab II maupun Bab III
berformat `.docx`, `.pdf`, `.odt`, atau `.tex`. Oleh karena itu, pemeriksaan Bab II
dan Bab III dilakukan terhadap sumber implementasi yang tersedia:

- `PANDUAN_CODING_AGENT_Mismada_Farm.md`;
- `README.md`;
- `README.deployment.md`;
- `docs/konfigurasi.md`;
- `docs/bukti/iterasi-1/uji-blackbox.md`;
- kode sumber Next.js dan skema PostgreSQL.

Teks Bab II yang sebenarnya, kutipan yang sudah digunakan pada BAB II, dan teks
Bab III yang sebenarnya harus dipadankan lagi oleh penulis sebelum dokumen akhir
digabungkan. Pernyataan dalam dokumen ini tidak menggantikan teks Bab II yang
perlu dilihat langsung.

## 2. Hasil Analisis

### 2.1 Kekurangan pembahasan metodologi

1. Pembahasan keamanan berisiko berhenti pada RBAC, sehingga Secure SDLC belum
   tampak sebagai proses berkelanjutan pada setiap tahap.
2. Ancaman belum dijabarkan berdasarkan aset, pengguna, data, dan alur
   transaksi POS. Daftar ancaman umum perlu dihindari.
3. Belum dibedakan antara rancangan keamanan, implementasi yang terbukti, dan
   kontrol yang masih direncanakan.
4. Implementasi secret, sesi, HTTPS/TLS, dan pencadangan perlu dijelaskan
   secara faktual tanpa menempatkan isi kredensial pada dokumen.
5. Pengujian keamanan belum mencakup secara jelas autentikasi, otorisasi,
   validasi input, pengelolaan sesi, dan komunikasi.
6. Unit testing, integration testing, acceptance testing, usability testing,
   dan cross-device testing perlu dijelaskan sebagai lapisan pengujian yang
   berbeda.
7. Pengujian lintas perangkat belum memanfaatkan informasi bahwa karyawan
   menggunakan HP berbeda. Spesifikasi perangkat yang benar-benar diuji masih
   perlu diisi.
8. Bukti pengujian saat ini terutama mencakup pengujian unit dan sebagian
   black-box iterasi 1. Perangkat nyata, SUS, serah terima, dan pencadangan
   belum memiliki bukti lengkap.

### 2.2 Keadaan implementasi yang dapat dipastikan

Yang dapat dipastikan dari kode:

- aplikasi menggunakan Next.js App Router, TypeScript, Route Handler, Drizzle
  ORM, Zod, PostgreSQL, Dexie, dan Service Worker;
- PIN disimpan sebagai bcrypt hash;
- sesi menggunakan cookie `httpOnly`, `sameSite=lax`, dan ditandatangani HMAC;
- hak akses diproses di UI dan diperkuat pada Route Handler;
- `DATABASE_URL` dan `SESSION_SECRET` divalidasi saat aplikasi dijalankan;
- validasi data diterapkan pada endpoint melalui Zod;
- transaksi penjualan menggunakan transaksi basis data dan idempotensi UUID;
- perubahan data penting dicatat pada tabel `log_aktivitas`;
- transaksi memiliki status, alasan pembatalan, dan pengecekan pada level
  basis data untuk mencegah penghapusan.

Yang belum dapat dipastikan atau belum ada bukti:

- jadwal pencadangan dan hasil pemulihan;
- daftar perangkat, merek, resolusi, versi Android, dan versi browser yang
  benar-benar diuji;
- hasil acceptance testing dan usability testing dengan pengguna;
- hasil pengujian keamanan menyeluruh;
- bukti pemindaian kerentanan;
- rotasi dan masa berlaku rahasia;
- bukti HTTPS pada domain produksi `[PERLU KONFIRMASI]`;
- pemilihan akhir Neon atau Supabase sebagai basis data produksi.

Telah ditambahkan pada proyek:

- pengujian keamanan PIN, sesi, peran, dan validasi payload;
- skrip pemeriksaan rahasia pada file kerja;
- header keamanan pada konfigurasi Next.js;
- protokol acceptance testing, usability/SUS, dan cross-device;
- lembar bukti pengujian keamanan;
- perintah backup database melalui `pg_dump` beserta manifest.

## 8. Status Bukti Aktual

- 76 tes otomatis lulus dan build Next.js 42 rute berhasil pada 2026-11-29.
- Pemeriksaan rahasia pada file kerja lulus.
- Ada 2 temuan dependency moderate pada `uuid` melalui `exceljs`; belum
  diperbaiki agar tidak mengubah versi ExcelJS secara paksa.
- Skrip backup telah dibuat, tetapi backup nyata belum dapat dibuat pada mesin
  ini karena `pg_dump` belum tersedia.
- Acceptance testing, usability/SUS, cross-device, screenshot pengguna, dan
  uji HTTP keamanan menyeluruh tetap memerlukan pelaksanaan dengan pengguna
  atau perangkat nyata.

### 2.3 Temuan konfigurasi yang perlu ditangani

Berkas `README.deployment.md` saat ini memuat nilai yang tampak sebagai
`DATABASE_URL` dan `SESSION_SECRET` produksi. Kedua nilai tersebut tidak boleh
dipublikasikan atau dipertahankan sebagai nilai tetap. Tim perlu segera
memutar kredensial yang terpapar, menghapus nilainya dari repository dan riwayat
yang dibagikan, lalu menyimpannya kembali sebagai Secret pada platform deploy.

Temuan ini merupakan temuan penanganan rahasia, bukan bukti bahwa aplikasi
telah lolos pengujian keamanan.

## 3. Hasil Pencarian Referensi

Referensi berikut dapat diverifikasi dari sumber resmi atau penerbit.

1. **IEEE Computer Society.** *SWEBOK: Guide to the Software Engineering Body of
   Knowledge, Version 4.0.* 2024.
   - Digunakan untuk pengelompokan Software Requirements, Software Design,
     Software Construction, Software Testing, Software Maintenance, dan
     Software Security.
   - https://www.computer.org/education/bodies-of-knowledge/software-engineering/v4

2. **The Cyber Security Body of Knowledge.** *CyBOK 1.2.* 2026.
   - Digunakan untuk Secure Software Lifecycle, Software Security, threat
     modelling, dan secure development practice.
   - https://www.cybok.org/

3. **The Cyber Security Body of Knowledge.** *CyBOK 1.1.* 2021.
   - Versi yang mungkin telah digunakan dalam Bab II; gunakan versi ini bila
     Bab II memang mengutip CyBOK 1.1.
   - https://www.cybok.org/

4. **OWASP Foundation.** *Application Security Verification Standard (ASVS)
   5.0.0.* 2025.
   - Digunakan untuk kebutuhan dan indikator pengujian autentikasi,
     otorisasi, validasi input, session management, komunikasi, dan logging.
   - https://asvs.owasp.org/

5. **OWASP Foundation.** *Web Security Testing Guide, Version 4.2.*
   - Digunakan sebagai acuan metode pengujian aplikasi web dan web service.
   - https://owasp.org/projects/web-security-testing-guide

6. **Brooke, J.** "SUS: A Quick and Dirty Usability Scale." Dalam *Usability
   Evaluation in Industry*, P. W. Jordan, B. Thomas, B. A. Weerdmeester, dan
   I. L. McClelland (Ed.), Taylor & Francis, 1996, hlm. 189-194.
   - Digunakan untuk definisi dan skor usability testing dengan SUS.

7. **ISO/IEC 25010:2023.** *Systems and software engineering — Systems and
   software Quality Requirements and Evaluation (SQuaRE) — Product quality model.*
   - Digunakan untuk aspek usability dan compatibility lintas perangkat.
   - https://www.iso.org/standard/78175.html

8. **Vercel.** *Security Overview and Environment Variables.*
   - Digunakan untuk menjelaskan HTTPS, pengelolaan environment variables,
     dan shared responsibility.
   - https://vercel.com/docs/security
   - https://vercel.com/docs/environment-variables

9. **Neon.** *Security Overview and Backup Strategies.*
   - Digunakan untuk menjelaskan TLS database, perlindungan koneksi,
     titik pemulihan, dan pencadangan.
   - https://neon.com/docs/security
   - https://neon.com/docs/postgres/backup-restore/backups

Catatan: OWASP dan dokumen pemasok bukan pengganti SWEBOK/CyBOK sebagai landasan
teori utama. Perlu memeriksa kembali apakah Bab II telah menggunakan satu versi
CyBOK dan satu edisi SWEBOK tertentu agar sitasi Bab III dan daftar pustaka tetap
selaras.

## 4. Matriks Pemetaan Bab II–Bab III

| Konsep pada Bab II | Penerapan pada Bab III | Kondisi saat ini | Kekurangan | Revisi yang disarankan | Referensi |
|---|---|---|---|---|---|
| Software Security sebagai sifat kualitas sistem | Tahap 1 dan Tahap 6 | Keamanan terutama dibicarakan pada RBAC | Keamanan belum dibahas sebagai kebutuhan lintas tahap | Identifikasi ancaman berdasarkan aset/data/alur dan tetapkan kebutuhan keamanan serta uji penerimaannya | SWEBOK 4.0; CyBOK |
| Secure SDLC | Tahap 1–4 | Iterasi dan tahapan tersedia, tetapi Security Activities belum eksplisit | Tidak ada kaitan kebutuhan, perancangan, implementasi, dan pengujian keamanan | Tambahkan kegiatan keamanan pada setiap tahap yang relevan tanpa menambah tahap baru | SWEBOK 4.0; CyBOK |
| Threat identification / threat modelling | Tahap 1 Analisis kebutuhan | Belum tampak | Ancaman konkret terhadap POS belum dijabarkan | Gunakan STRIDE atau daftar ancaman yang disaring berdasarkan aset dan proses | CyBOK; OWASP ASVS |
| Least privilege | Tahap 2 Perancangan | RBAC tiga peran telah dirancang | Prinsip least privilege dan pemisahan tugas belum dijelaskan sistematis | Uraikan hak minimum dan larangan kasir mengubah harga, menerima barang, menyetujui opname, dan membatalkan transaksi | CyBOK; OWASP ASVS |
| Separation of duties | Tahap 2 dan arsitektur hak akses | Sebagian aturan terdapat pada BR/Tabel 4.10 | Belum dijelaskan sebagai prinsip | Jelaskan pemisahan kasir, penerus usaha, dan pemilik beserta transaksi sensitif | CyBOK; OWASP ASVS |
| Audit trail/activity logging | Tahap 2 dan 4 | Tabel dan helper pencatatan tersedia | Pelaksanaan pencatatan belum dijelaskan sebagai kontrol keamanan | Jelaskan aktor, waktu, aksi, objek, detail, dan kepemilikan log; bedakan desain dan bukti implementasi | SWEBOK 4.0; OWASP ASVS |
| Confidentiality/integrity/availability | Tahap 1, 2, dan 6 | Keamanan sering diperlakukan sebagai kontrol akses | Tidak ada pemetaan kebutuhan CIA pada sistem | Buat kebutuhan seperti rahasia PIN/kredensial, integritas transaksi/stok, dan ketersediaan mode lemah | CyBOK; OWASP ASVS |
| Secure session management | Tahap 2 dan 6 | Cookie httpOnly dan sesi bertanda tangan telah diimplementasikan | Masa berlaku dan atribut cookie perlu dijelaskan; bukti pengujian belum lengkap | Uji akses tanpa sesi, sesi kedaluwarsa, pemalsuan cookie, dan logout | OWASP ASVS/WSTG |
| Secure communication | Tahap 2 dan 6 | Vercel menginisiasi HTTPS; koneksi DB menggunakan SSL pada produksi | Belum dijelaskan status implementasi dan uji ketelusurannya | Jelaskan HTTPS/TLS pada aplikasi dan koneksi DB; jangan klaim bila domain/sertifikat belum diverifikasi | Vercel; Neon |
| Secret/configuration management | Tahap 4 Implementasi | `DATABASE_URL` dan `SESSION_SECRET` tersedia sebagai env; `.env.example` ada | Tidak ada prosedur rotasi, ownership, dan pencegahan commit rahasia yang terdokumentasi | Jelaskan penyimpanan Secret, pemisahan lingkungan, rotasi, dan larangan commit | OWASP ASVS; Vercel docs |
| Input validation | Tahap 2, 4, dan 6 | Zod dan skema endpoint digunakan | Belum dinyatakan sebagai kontrol keamanan | Uji tipe, nilai negatif, data wajib, nilai enum, panjang PIN, dan ID yang tidak valid | OWASP ASVS/WSTG |
| Database security/backup | Tahap 2 dan 4 | Neon atau Supabase belum dipilih final; backup belum dijadwalkan | Belum ada bukti backup dan pemulihan | Tentukan penyedia final, SSL, koneksi terbatas, jadwal backup, retention, dan uji restore | SWEBOK 4.0; Neon/Vercel |
| Software Construction | Tahap 4 | TypeScript, Route Handler, Drizzle, Zod tersedia | Penjelasan pengembangan perlu dipisahkan per jenis pengujian internal | Jelaskan unit/integration test berdasarkan struktur proyek nyata | SWEBOK 4.0 |
| Software Testing | Tahap 4–6 | Unit test dan black-box ada | Lapisan pengujian belum terstruktur; acceptance/usability/cross-device belum terpisah | Tambahkan unit, integration, security, acceptance, usability, dan cross-device testing | SWEBOK 4.0; OWASP WSTG |
| Usability | Tahap 5/6 | SUS direncanakan | Indikator dan sampel pengguna belum tersedia | Tentukan tugas, indikator, SUS, kriteria hasil, dan keterbatasan hasil | Brooke 1996; ISO/IEC 25010 |
| Compatibility | Tahap 6 | Responsif dan PWA sudah dirancang | Spesifikasi perangkat aktual belum ada | Buat matriks perangkat nyata dan uji resolusi, Android, browser, navigasi, serta fungsi inti | ISO/IEC 25010 |
| Software Maintenance | Pasca pengujian/serah terima | Log aktivitas dan dokumentasi konfigurasi tersedia | Jadwal pembaruan, koreksi, dan backup belum dijelaskan | Hubungkan temuan, patch, regresi, pencadangan, dan rotasi rahasia | SWEBOK 4.0 |

## 5. Revisi Teks Bab III

Teks berikut dapat disisipkan pada subbab Tahap 1–6 dengan penyesuaian nomor
subbab dan gaya sitasi TA.

### 5.1 Tahap 1 – Analisis Kebutuhan

Analisis kebutuhan tidak hanya difokuskan pada kebutuhan fungsional dan kinerja,
tetapi juga mengidentifikasi aset yang perlu dilindungi, aktor yang berinteraksi
dengan sistem, dan proses yang dapat menimbulkan risiko. Aset utama meliputi akun
pengguna, PIN, data master barang, harga, stok, transaksi penjualan, piutang,
hutang, laporan keuangan, serta riwayat aktivitas. Pengguna utama terdiri atas
Pemilik, Penerus Usaha, dan Kasir.

Identifikasi ancaman dilakukan dengan memperhatikan kondisi penggunaan aplikasi
pada warung serba usaha, yaitu penggunaan PWA pada perangkat HP yang dapat
berbeda, koneksi internet yang tidak selalu stabil, proses penjualan yang cepat,
serta penggunaan satu akun pada beberapa perangkat. Ancaman relevan ditinjau
dari kerahasiaan, integritas, dan ketersediaan, antara lain:

| Ancaman | Skenario pada POS | Dampak yang ingin dicegah | Penanganan/indikator |
|---|---|---|---|
| Penyalahgunaan akun atau PIN | Akun dipakai oleh pengguna yang tidak berwenang | Transaksi atau perubahan data tidak sah | Autentikasi, verifikasi PIN, sesi terbatas, catatan login |
| Eskalasi hak akses | Kasir mengakses endpoint penerimaan, perubahan harga, opname, atau pembatalan | Kerugian data dan pelanggaran pemisahan tugas | RBAC dua lapisan dan uji HTTP 401/403 |
| Perubahan transaksi atau stok tanpa jejak | Aksi sensitif dilakukan tanpa pencatatan | Sulit melakukan penelusuran dan pertanggungjawaban | `log_aktivitas` yang berisi aktor, aksi, objek, waktu, dan detail |
| Manipulasi harga atau jumlah | Pengguna mengirim angka, enum, atau ID yang tidak valid | Salah total, stok, piutang, atau laporan | Zod, validasi server, pemisahan harga manual dari master |
| Penghapusan transaksi tidak sah | Pengguna mengubah atau menghapus riwayat penjualan | Hilang atau rusaknya bukti transaksi | Tanpa operasi DELETE; pembatalan beralasan untuk Penerus Usaha |
| Sesi dicuri atau dipalsukan | Token cookie dibaca atau dimodifikasi | Akses tanpa login sah | Cookie httpOnly, HMAC, masa berlaku, dan pengujian logout |
| Penyadapan komunikasi | Kredensial atau data dikirim melalui koneksi tidak aman | Kebocoran data pada jalur komunikasi | HTTPS/TLS pada layanan produksi dan koneksi database |
| Kebocoran secret | Kredensial ditempel pada repository atau log | Penyalahgunaan database dan sesi | Environment variables, Secret pada platform, larangan commit |
| Kehilangan data | Kesalahan data, kegagalan sistem, atau penghapusan layanan | Transaksi dan stok tidak dapat dipulihkan | Pencadangan terjadwal, retention, dan uji pemulihan |
| Gangguan koneksi | Jaringan tidak tersedia saat penjualan | Transaksi tertunda atau hilang | Antrean lokal Dexie, sinkronisasi ulang, UUID idempotensi |

Ancaman yang ditetapkan di tahap ini diterjemahkan menjadi kebutuhan keamanan
yang dapat diuji pada tahap pengujian. Contohnya, kasir harus ditolak oleh
server saat mengubah harga, PIN tidak disimpan sebagai teks biasa, pengguna
tanpa sesi harus memperoleh HTTP 401, sesi tidak dapat dipalsukan, dan
validasi masukan harus menolak data tidak sesuai skema.

### 5.2 Tahap 2 – Perancangan Sistem dan Keamanan

#### 5.2.1 Kendali akses berbasis peran

Rancangan hak akses menggunakan RBAC untuk Pemilik, Penerus Usaha, dan Kasir.
Penerapan least privilege dilakukan dengan memberikan hak minimum yang
diperlukan oleh masing-masing peran, sedangkan separation of duties diterapkan
agar tindakan keuangan atau pembetulan data sensitif tidak dilakukan semata oleh
kasir operasional.

Daftar hak akses rinci mengikuti matriks yang telah ditetapkan pada desain
sistem. Secara ringkas:

- Kasir dapat melakukan penjualan, kasbon, dan tugas operasional yang telah
  ditetapkan, tetapi tidak dapat mengubah harga master atau menyetujui tindakan
  koreksi sensitif;
- Penerus Usaha dapat melakukan pembaharuan harga dan pembatalan transaksi
  dengan alasan sesuai BR-13;
- Pemilik memiliki akses pelaporan dan riwayat aktivitas sesuai kebutuhan
  pengawasan.

Hak akses ditegakkan pada antarmuka dan pada server. Penyembunyian menu hanya
berfungsi sebagai pembatas tampilan, sedangkan penolakan permintaan dilakukan
oleh helper otorisasi pada setiap Route Handler yang sensitif. Permintaan tanpa
sesi ditolak dengan HTTP 401 dan permintaan yang memiliki sesi tetapi tidak
memiliki peran yang sesuai ditolak dengan HTTP 403.

#### 5.2.2 Audit trail dan integritas transaksi

Aktivitas yang mengubah data direncanakan dicatat pada tabel `log_aktivitas`,
setidaknya memuat pengguna pelaku, aksi, objek, detail, dan waktu. Rancangan ini
digunakan untuk mendukung penelusuran perubahan harga, penerimaan barang,
penjualan, pembatalan, penerimaan kasbon, retur, stok opname, dan pengeluaran.

Pada implementasi, helper pencatatan dan pemanggilan pada endpoint telah
disiapkan. Bukti bahwa semua endpoint mutasi mencatat aktivitas secara konsisten
harus diperiksa pada pengujian dan pelaksanaan implementasi. Klaim “setiap
perubahan tercatat” tidak dapat ditegakkan sampai cakupan endpoint dan hasil
audit selesai diperiksa.

Transaksi tidak dirancang untuk dihapus. Pembatalan dilakukan dengan mengubah
status transaksi, menyimpan alasan, aktor, dan waktu pembatalan. Mekanisme ini
memperhatikan BR-13/FR-17 dan mendukung audit.

#### 5.2.3 Komunikasi, basis data, dan infrastruktur

Komunikasi produksi dirancang menggunakan HTTPS/TLS, termasuk untuk endpoint
aplikasi dan akses basis data PostgreSQL. Vercel menyediakan HTTPS pada
deployment, sedangkan penyedia database terkelola seharusnya dikonfigurasi agar
koneksi membutuhkan SSL/TLS. Penyataan bahwa HTTPS/TLS telah terlaksana perlu
memiliki bukti domain produksi atau layar deployment yang aktif.

Pemilihan PWA, Next.js Route Handler, dan serverless Vercel dirancang untuk
meminimalkan pengelolaan server, menerapkan pembaruan platform, dan menyederhanakan
penyebaran aplikasi. Tanggung jawab keamanan tetap dibagi: penyedia mengelola
lapisan platform dan jaringan, sedangkan tim mengelola kode aplikasi, konfigurasi,
rahasia, otorisasi, validasi input, data, dan hak akses penggunaan. Keuntungan
teknis tersebut tidak menggantikan keamanan pada lapisan aplikasi.

PostgreSQL terkelola dipilih untuk memusatkan penyimpanan data, mengurangi
pengelolaan infrastruktur database secara manual, dan memanfaatkan fitur TLS,
backup, serta pemulihan penyedia. Pemilihan Neon atau Supabase sebagai penyedia
produksi final belum dapat dinyatakan sebelum keputusan konfigurasi dan bukti
deployment dikonfirmasi. Implementasi produksi harus membatasi akses koneksi,
memakai akun database minimum, mengaktifkan SSL, dan memastikan pencadangan
serta pemulihan ditetapkan.

#### 5.2.4 Batas rancangan dan implementasi

Rancangan mencakup kebijakan least privilege, separation of duties, audit trail,
HTTPS/TLS, pengelolaan secret, pencadangan, validasi input, dan pengujian
keamanan. Rancangan belum berarti setiap mekanisme telah diuji. Implementasi
yang telah terbukti di repositori meliputi bcrypt untuk PIN, cookie sesi,
RBAC pada Route Handler, Zod, log helper, dan transaksi database. Pencadangan,
kerentanan aktif, TLS domain produksi, dan pemilihan penyedia final tetap
memerlukan bukti pada tahap implementasi atau pengujian.

### 5.3 Tahap 4 – Implementasi dan Pengembangan

Implementasi dilakukan menggunakan Next.js 16 App Router, TypeScript, Tailwind
CSS, Route Handler, Drizzle ORM, Zod, PostgreSQL, dan Vitest. Penerapan keamanan
pada implementasi meliputi hashing PIN, cookie sesi, RBAC, validasi masukan,
penggunaan integer rupiah, dan pencatatan audit.

#### 5.3.1 Pengelolaan secret dan konfigurasi

Secret tidak ditulis pada kode atau dokumentasi. `DATABASE_URL` dan
`SESSION_SECRET` disimpan sebagai environment variable pada masing-masing
lingkungan dan wajib dipisahkan untuk pengembangan, pengujian, dan produksi.
Nilai tersebut tidak boleh ditulis pada README, screenshot, log, atau source
code.

Pada deployment Vercel, variabel sensitif disimpan sebagai Environment
Variables/Secret. Saat perubahan dilakukan, deployment baru menggunakan nilai
yang diperbarui; rotasi perlu dilakukan bila secret diduga terpapar. `.env.local`
tidak disimpan pada repository dan `.env.example` hanya memuat nama variabel,
bukan nilai rahasia.

Bila API key atau token lain ditambahkan di masa mendatang, API key menggunakan
scope terbatas dan token masa berlakunya dibatasi. Penggunaan secret pada sisi
klien PWA harus dihindari karena kode klien dapat diakses pengguna.

#### 5.3.2 Pencadangan data

Pencadangan data direncanakan pada penyedia PostgreSQL terkelola dan/atau
melalui ekspor `pg_dump`. Jadwal yang akan diputuskan antara lain frekuensi,
lokasi penyimpanan, retention, kontrol akses, dan tanggung jawab pemulihan.
Sampel konfigurasi backup disiapkan pada dokumentasi serah terima, tetapi jadwal
yang final dan bukti pemulihan `[PERLU KONFIRMASI]`.

Pengujian pencadangan seharusnya mencakup:

1. membuat data uji;
2. menjalankan backup;
3. memulihkan ke basis data terpisah;
4. membandingkan jumlah transaksi, stok, dan catatan penting;
5. mencatat waktu pemulihan dan kegagalan yang ditemukan.

#### 5.3.3 Pembagian tanggung jawab tim

Implementasi dan pengujian dilaksanakan sesuai tugas pengembangan yang tercantum
pada proposal, antara lain analisis kebutuhan, perancangan, implementasi
modul, pengujian internal, demonstrasi, dan evaluasi dengan pengguna. Kegiatan
keamanan yang memerlukan peninjauan diperlakukan sebagai task lintas tahap:

- pengembang memastikan validasi, RBAC, secret, dan pencatatan;
- penguji memeriksa kebutuhan keamanan dan kerentanan yang diketahui;
- pengelola/Pemilik menyetujui hak akses sensitif dan jadwal pencadangan;
- penerus usaha bertanggung jawab pada perubahan/pembatalan yang membutuhkan
  kewenangan sesuai aturan bisnis.

Pembagian ini tidak mengubah tanggung jawab akhir tim untuk melakukan review,
regresi, dan dokumentasi hasil.

#### 5.3.4 Unit testing dan integration testing

**Unit testing** digunakan untuk memeriksa fungsi atau komponen individual
secara terpisah. Pada proyek ini, unit testing dijalankan dengan Vitest pada
logika domain dan helper validasi, misalnya pencocokan barcode, alokasi FEFO,
perhitungan kembalian, kas harian, laba, saldo, opname, retur, titip jual,
validasi payload, dan mekanisme sesi. Tujuannya adalah memastikan hasil fungsi
benar untuk input normal, input batas, dan input yang tidak valid tanpa
ketergantungan pada basis data.

**Integration testing** digunakan untuk memeriksa interaksi antar modul aplikasi,
Route Handler, database, dan komponen PWA. Pada proyek ini, integration testing
mencakup alur POST penjualan yang menghubungkan Route Handler, Drizzle,
transaksi PostgreSQL, tabel stok, detail penjualan, piutang, atau titip jual.
Pengujian juga mencakup login dengan cookie sesi, pemanggilan API, validasi Zod,
penyimpanan data, pencatatan log, dan sinkronisasi antrean Dexie. Tujuan
integration testing adalah memastikan hasil akhir antar komponen konsisten dan
gagal secara atomik bila satu bagian transaksi mengalami kegagalan.

Jenis pengujian dipilih sesuai ruang lingkup. Unit testing tidak mengklaim
bahwa endpoint berjalan atau database terhubung. Integration testing tidak
menggantikan pengujian pengguna akhir dan pengujian lintas perangkat.

#### 5.3.5 Acceptance testing

Acceptance testing merupakan lapis validasi akhir yang dilakukan bersama
pengguna akhir untuk memastikan sistem memenuhi kebutuhan dan kriteria
penerimaan yang telah ditetapkan. Pada proyek ini, pengguna yang dilibatkan
adalah Pemilik/Pengguna yang mewakili pengelola, Penerus Usaha, dan Kasir.

Skenario acceptance testing didasarkan pada kebutuhan fungsional dan alur kerja,
misalnya login per peran, pencarian atau pemindaian barang, penjualan tunai,
kasbon, penerimaan barang, stok opname, retur, laporan, dan pembatalan
transaksi. Kriteria penerimaan mencakup hasil transaksi yang benar, perubahan
stok yang sesuai, hak akses yang tepat, pencatatan audit yang terbaca, dan
langkah yang dapat diselesaikan dengan bahasa antarmuka yang sederhana.

Hasil acceptance testing dicatat sebagai sesuai atau perlu perbaikan beserta
temuan, aktor pengguna, langkah, hasil aktual, serta tindak lanjut. Angka
keberhasilan hanya dapat ditulis setelah uji bersama pengguna dilakukan.

#### 5.3.6 Usability testing

Usability testing dilaksanakan terpisah dari acceptance testing untuk menilai
kemudahan penggunaan, kejelasan antarmuka, dan kemampuan pengguna menyelesaikan
tugas. Pengujian mempertimbangkan karakteristik pengguna kasir yang
berliterasi digital terbatas, penggunaan layar sentuh, dan kebutuhan tombol
besar.

Aspek yang dievaluasi meliputi:

- kemudahan memilih akun dan memasukkan PIN;
- kejelasan menu dan langkah penjualan;
- kemudahan menemukan barang melalui barcode, katalog, atau harga manual;
- kejelasan jumlah, harga, total, kembalian, dan pesan kesalahan;
- kemudahan navigasi pada layar HP;
- waktu dan jumlah kesalahan saat menyelesaikan tugas inti.

Instrumen SUS dapat digunakan untuk mengukur persepsi kemudahan penggunaan.
Skor rata-rata SUS ≥68 yang tercantum pada rencana hanya dapat dijadikan target
atau kriteria apabila pengujian benar-benar dilakukan terhadap sampel pengguna
dan hasilnya dicatat. Instrumen SUS tidak menggantikan pengamatan dan wawancara
terkait kesulitan menyelesaikan tugas.

#### 5.3.7 Cross-device testing

Pengujian lintas perangkat dilakukan untuk mengevaluasi kompatibilitas PWA pada
perangkat yang digunakan karyawan, sesuai Bab III.2.3. Perangkat yang dipilih
minimal mencakup kombinasi resolusi dan merek/Android yang benar-benar tersedia,
misalnya HP kelas menengah dan HP berbeda merek. Setiap perangkat dicatat
dengan merek, model, versi Android, resolusi, browser, dan versi aplikasi.

Skenario lintas perangkat meliputi login, tampilan dasbor, pencarian barang,
scan barcode atau fallback ZXing, penjualan tunai, kasbon, penerimaan, laporan,
instalasi PWA, navigasi, dan pemakaian ketika sinyal lemah. Aspek yang diperiksa
meliputi responsivitas, pemenggalan teks, ukuran tombol, scroll, keterlihatan
pesan, fungsi kamera, ketepatan navigasi, dan konsistensi data.

Hasil uji dicatat sebagai jumlah perangkat lulus/gagal untuk tiap skenario.
Tidak boleh disebut sebagai pengujian lintas perangkat apabila hanya dilakukan
pada satu emulator atau satu browser.

### 5.4 Tahap 6 – Pengujian Keamanan

Pengujian keamanan dilakukan sebagai bagian dari pengujian sistem untuk
memastikan bahwa kebutuhan keamanan telah dipenuhi dan kerentanan yang telah
dikenal telah diperiksa. Pengujian mengacu pada keamanan aplikasi pada Bab II,
khususnya kerahasiaan, integritas, ketersediaan, autentikasi, otorisasi,
validasi, pengelolaan sesi, pencatatan, dan komunikasi.

Metode, tujuan, dan indikator keberhasilan dirangkum pada tabel berikut.

| Pengujian | Metode | Tujuan | Indikator keberhasilan |
|---|---|---|---|
| Autentikasi | Skenario login dengan PIN benar/salah, akun aktif/nonaktif | Memastikan hanya pengguna sah dapat masuk | Kredensial benar membuat sesi; kredensial salah atau akun nonaktif ditolak; PIN tidak muncul sebagai teks biasa |
| Otorisasi | Pemanggilan endpoint menggunakan peran berbeda dan tanpa sesi | Memastikan hak akses minimum | Tanpa sesi HTTP 401; peran yang tidak berwenang HTTP 403; UI tidak menjadi satu-satunya kendali |
| Validasi input | Mengirim nilai kosong, negatif, tipe salah, enum tidak dikenal, ID invalid, dan format PIN tidak sesuai | Memastikan server menolak payload tidak sah | Zod atau respon validasi menolak input; tidak ada perubahan data; pesan dapat dipahami |
| Pengelolaan sesi | Memodifikasi/mengulang token, logout, menunggu kedaluwarsa, membuka endpoint tanpa cookie | Memastikan sesi tidak dapat dipalsukan dan masa berlaku ditegakkan | Token valid hanya milik pengguna; token palsu ditolak; logout menghapus cookie; sesi kedaluwarsa ditolak |
| Pemisahan tugas | Kasir mencoba ubah harga/penerimaan/opname/pembatalan; Penerus Usaha melakukan tugas berwenang | Memastikan tidak ada eskalasi hak | Aksi sensitif ditolak kasir; Penerus Usaha dapat melakukan tindakan berwenang sesuai matriks |
| Integritas transaksi | Uji ulang UUID, kegagalan sebagian endpoint, harga manual, pengurangan stok | Memastikan transaksi tidak digandakan dan tidak berubah parsial | Ulang UUID mengembalikan hasil lama; transaksi basis data rollback pada kegagalan; harga master tetap bila harga manual |
| Audit trail | Membandingkan aksi mutasi dengan tabel log | Memastikan aktivitas sensitif dapat ditelusuri | Log memuat aktor, aksi, objek, detail, dan waktu; ruang kosong/bentuk tidak konsisten ditindaklanjuti |
| Penyimpanan rahasia | Pemeriksaan repository, environment, build, dan log | Menghindari kebocoran `DATABASE_URL`, `SESSION_SECRET`, dan secret lain | Tidak ada secret pada kode/README/log; variabel produksi tersimpan sebagai Secret; kredensial lama diputar bila terpapar |
| HTTPS/TLS | Membuka domain produksi dan memeriksa sertifikat, redirect, serta koneksi database | Melindungi komunikasi data | Layanan produksi HTTPS aktif; koneksi DB SSL/TLS aktif; sertifikat dan nama host valid |
| Kerentanan yang dikenal | Pemeriksaan konfigurasi Next.js, dependency, dan OWASP ASVS/WSTG pada area yang relevan | Menemukan kerentanan yang dapat diperiksa | Temuan dicatat, direproduksi, diberi prioritas, dan diuji ulang setelah diperbaiki |
| Pencadangan | Membuat data uji, backup, restore ke lingkungan terpisah | Memastikan data dapat dipulihkan | Jumlah transaksi, stok, akun, dan data referensi cocok setelah pemulihan; hasil dan waktu dicatat |

Pengujian tidak terbatas pada penolakan kasir pada satu endpoint. Uji autentikasi,
otorisasi, validasi, sesi, komunikasi, log, dan pencadangan dilakukan sesuai
fitur serta infrastruktur yang dipakai. Hasil negatif atau temuan tanpa bukti
harus ditulis sebagai belum diuji atau perlu perbaikan, bukan sebagai lulus.

## 6. Daftar Perubahan yang Direkomendasikan

1. Menambahkan tahap threat identification pada analisis kebutuhan.
2. Menambahkan tabel ancaman berdasarkan aset dan proses POS.
3. Memperjelas least privilege dan separation of duties pada RBAC.
4. Menjelaskan audit trail, HTTPS/TLS, dan pembatasan infrastruktur pada perancangan.
5. Memisahkan rancangan, implementasi, dan bukti pengujian.
6. Menambahkan pengelolaan secret dan pencadangan pada implementasi.
7. Memisahkan unit testing dan integration testing berdasarkan teknologi nyata.
8. Mengubah lapis validasi akhir menjadi acceptance testing.
9. Menambahkan usability testing dengan tugas dan SUS.
10. Menambahkan cross-device testing berdasarkan HP karyawan yang benar-benar digunakan.
11. Memperluas pengujian keamanan dengan autentikasi, otorisasi, validasi,
    sesi, komunikasi, audit, dan backup.
12. Menambahkan tabel pemetaan antara Bab II dan penerapan pada Bab III.

## 7. Validasi Akhir

Sebelum teks ini dimasukkan ke TA, penulis perlu melakukan pemeriksaan berikut:

- [ ] Padankan istilah dengan istilah yang benar-benar digunakan pada Bab II.
- [ ] Gunakan satu versi SWEBOK dan satu versi CyBOK secara konsisten.
- [ ] Pastikan sitasi Bab II yang lama tidak dihapus atau dipertukarkan.
- [ ] Konfirmasi penyedia PostgreSQL produksi: Neon atau Supabase.
- [ ] Konfirmasi URL/domain produksi dan bukti HTTPS/TLS.
- [ ] Konfirmasi jadwal, retention, dan pemulihan backup.
- [ ] Konfirmasi seluruh akun uji, peran, dan PIN uji sebelum serah terima.
- [ ] Ganti dan mutasi semua secret yang pernah dipublikasikan.
- [ ] Cantumkan merek, model, Android, resolusi, dan browser yang benar-benar diuji.
- [ ] Isi hasil acceptance testing dan SUS hanya berdasarkan data nyata.
- [ ] Tambahkan screenshot dan temuan pada `docs/bukti/iterasi-N/` sesuai aturan proyek.
- [ ] Pastikan tabel FR/BR/UC yang digunakan konsisten dengan Bab I–III.

Sampai penulis memberikan Bab II dan Bab III lengkap, bagian yang berasal dari
dugaan atau dokumen ringkas tetap ditandai untuk konfirmasi. Tidak disarankan
menuliskan keterangan lulus, skor SUS, atau bukti pengujian yang belum
dilaksanakan.
