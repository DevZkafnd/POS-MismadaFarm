# Deploy ke Vercel

## ✅ Status Setup
- ✅ Database Neon (Singapore) terhubung dan berisi data
- ✅ Schema & seed data loaded (121 barang, 3 akun)
- ✅ Build lokal berhasil
- ✅ Health check API passed: `{"status":"ok","database":"connected"}`
- ✅ Repository pushed ke GitHub
- ✅ Responsif mobile (Tailwind mobile-first)

## 🔎 Verifikasi Konfigurasi (2026-12-13)

Konfigurasi deploy diperiksa ulang dan **sudah siap** untuk Vercel + Neon:

- `vercel.json` — `framework: nextjs`, region **sin1 (Singapore)** selaras dengan Neon
  **ap-southeast-1**, header khusus `/sw.js` (service worker PWA) & `/manifest.webmanifest`.
- Klien DB [src/lib/db/index.ts](file:///d:/projekan/POS%20mismada%20farm/src/lib/db/index.ts) memakai
  `postgres(url, { max: 1, prepare: false })` → kompatibel dengan **connection pooler Neon** (serverless).
- `.gitignore` & `.vercelignore` mengecualikan `.env*` (kecuali `.env.example`), `.next`, `.vercel`,
  serta artefak uji — **kredensial tidak ikut ter-commit**.
- Variabel yang wajib diisi di Vercel (Production): `DATABASE_URL` (URL **pooled**, `sslmode=require`)
  dan `SESSION_SECRET`.

## 🚀 Deploy ke Vercel

### 1. Import dari GitHub
Buka: https://vercel.com/new

- Pilih repository: **DevZkafnd/POS-MismadaFarm**
- Framework: Next.js (auto-detected)

### 2. Environment Variables

Tambahkan 2 variabel untuk **Production**:

**DATABASE_URL** (PostgreSQL terkelola dengan pooled connection):
Gunakan URL yang dibuat pada Neon/Supabase. Pastikan mode SSL aktif:
`sslmode=require` atau konfigurasi SSL/TLS yang setara.

**SESSION_SECRET**:
Gunakan string acak yang dibuat melalui perintah berikut. Jangan menempelkan
nilai hasilnya ke README, source code, screenshot, atau log:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Deploy
- Klik **Deploy**
- Tunggu build (~2-3 menit)
- URL akan jadi: `https://pos-mismada-farm.vercel.app` atau custom

### 4. Verifikasi
Setelah deploy, test:
- ✅ Buka di browser: halaman login muncul
- ✅ Login dengan akun masing-masing (PIN diatur oleh pemilik lewat Kelola Pengguna)
- ✅ Buka di Chrome Android: PWA installable
- ✅ Test barcode scanner (HTTPS required ✓)
- ✅ Add to Home Screen

## 👤 Akun Default

PIN diatur oleh pemilik lewat Kelola Pengguna.

| Nama | Peran | Akses |
|------|-------|-------|
| Lusi | Pemilik | Full (laporan, rekap, log) |
| Ani | Kasir | Terbatas (jual, kasbon) |
| Bambang | Penerus Usaha | Full (seperti pemilik) |

⚠️ **WAJIB GANTI PIN SEMUA AKUN SETELAH DEPLOY!**

## 🌍 Region Setup
- **Database**: Singapore (ap-southeast-1) ✓
- **Vercel**: Singapore (sin1) — sudah dikonfigurasi di `vercel.json`

## 📱 Mobile Testing Checklist
- [ ] Login berhasil
- [ ] Barcode scanner buka kamera
- [ ] Scan barcode berhasil (test: `8991000000001`)
- [ ] Add to Home Screen
- [ ] Offline mode (antrean penjualan)
- [ ] PWA icon muncul di launcher

## 🔧 Troubleshooting

### Build Error
- Pastikan kedua env vars sudah diset **sebelum** deploy
- Check Vercel logs: `npm run build` harus pass

### Database Connection Error
- Verifikasi DATABASE_URL dengan `?sslmode=require`
- Pastikan pakai URL **pooled** bukan direct

### Barcode Scanner Tidak Buka
- Harus HTTPS (Vercel auto-provide ✓)
- Browser harus Chrome/Edge (BarcodeDetector API)
- Fallback ke ZXing untuk Safari/Firefox

## 📊 Data yang Sudah Ada
- 5 lini usaha (Kelontong, Kerupuk Kulit, dll)
- 121 barang master
- 3 akun pengguna
- Semua tabel schema siap
