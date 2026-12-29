# 00 — Baseline Pengujian (Fase 0)

Tanggal: 2026-12-13 · Branch kerja: `usability-and-verification` · Commit baseline: `f34adb9` (branch `main`).

Dokumen ini merekam kondisi awal repositori **sebelum** perbaikan usability/verifikasi apa pun.
Semua angka di bawah berasal dari perintah yang benar-benar dijalankan pada mesin ini.

---

## 1. Stack dan cara menjalankan (dari `README.md`, `docs/konfigurasi.md`, `package.json`)

| Bagian | Nilai (nyata dari repo) |
|---|---|
| Kerangka | Next.js **16.4.6** (App Router, Turbopack) + TypeScript **^5** |
| React | **19.3.0** |
| Styling | Tailwind CSS **4.3.3** (`@tailwindcss/turbopack`) |
| Basis data | PostgreSQL — di mesin ini memakai **Neon** (cloud), driver `postgres` ^4.1.1 |
| ORM / validasi | Drizzle ORM ^0.45.4 · Zod ^4.6.7 |
| Uji otomatis | Vitest ^5.1.1 |
| Ekspor | `pdf-lib` ^1.17.1 (PDF), `exceljs` ^4.4.0 (Excel) |
| Offline | Dexie ^4.4.7 + Service Worker (`public/sw.js`) |
| Node / npm | Node **v22.12.0**, npm **10.9.0** |

Perintah kunci (dari `package.json`):

```bash
npm install          # pasang dependensi
npm run dev          # jalankan (http://localhost:3000)
npm test             # uji otomatis Vitest
npm run lint         # ESLint
npx tsc --noEmit     # pemeriksaan tipe
npm run build        # build produksi
npm run seed         # 5 lini, 3 peran, 3 akun, 121 barang
```

Variabel lingkungan tersedia pada `.env.local` (`DATABASE_URL`, `SESSION_SECRET`).
Akun uji (PIN diatur oleh pemilik lewat Kelola Pengguna): `pemilik` (Pemilik), `penerus` (Penerus Usaha), `kasir` (Kasir).

---

## 2. Hasil perintah baseline

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Uji otomatis | `npm test` | **76 lulus / 76** dari **16 berkas** (durasi ~20 s). 0 gagal. |
| Lint | `npm run lint` | **Bersih** (exit 0, tanpa temuan). |
| Tipe | `npx tsc --noEmit` | **Bersih** (exit 0, tanpa galat). |
| Build produksi | `npm run build` | **Sukses**, dikompilasi dalam ~88 s. **42 rute** (17 halaman + 25 endpoint API). 0 peringatan build. |
| Koneksi DB | `GET /api/health` | `{"status":"ok","database":"connected"}` |
| Data uji | `GET /api/barang?limit=200` | **124 barang** termuat (melebihi syarat minimal 100). |
| Akun | `GET /api/auth/akun` | 3 akun: `pemilik`, `penerus`, `kasir`. |

Catatan: nilai "65 tes" pada `README.md` sudah usang; jumlah nyata saat ini **76 tes**
(bertambah karena berkas `password.test.ts`, `peran.test.ts`, `penjualan.test.ts`, dll.).

### Rincian berkas uji otomatis (16 berkas, 76 tes)

- `src/lib/domain/`: barcode (7), stok (8), kas (5), laporan (7), retur (3), opname (7),
  titip (5), saldo (3), ekspor (9)
- `src/lib/auth/`: password (2), peran (3), session (3)
- `src/lib/validasi/`: barang (5), penjualan (4)
- `src/lib/offline/tipe` (2), `src/lib/env` (3)

Jumlah: 7+8+5+7+3+7+5+3+9+2+3+3+5+4+2+3 = **76**.

---

## 3. Peringatan / temuan awal (baseline)

1. **Audit dependency (calon BUG-04)** — `npm audit` melaporkan **14 kerentanan**
   (1 low, 10 moderate, 2 high, 1 critical). Mayoritas berasal dari rantai dependensi
   `exceljs` (`archiver`, `zip-stream`, `unzip`, `unzipper`, `uuid`, `rimraf`, `glob`, `minimatch`).
   Perbaikan penuh menuntut `npm audit fix --force` (memundurkan `exceljs` → breaking). **Belum diperbaiki** di baseline ini; dicatat untuk Fase 2 butir 16.
2. Uji otomatis saat ini murni **unit/domain** (fungsi murni) — belum ada uji integrasi HTTP
   maupun uji E2E browser pada baseline (uji HTTP dilakukan manual via `curl`/`Invoke-WebRequest`
   pada iterasi sebelumnya, lihat `docs/bukti/iterasi-1/uji-blackbox.md`).

---

## 4. Perkakas E2E (Fase 0d)

- Dipasang: **`@playwright/test`** sebagai `devDependency` (baru).
- Browser: **Chromium** Playwright (`npx playwright install chromium`), selesai tanpa galat.
- Viewport target ponsel: **360×640** dan **390×844** (dikonfigurasi pada `playwright.config.ts`).
- Aplikasi dijalankan dari `npm run dev` (http://localhost:3000) dengan data uji di atas.

---

## 5. Ringkasan Fase 0

Baseline sehat: **build sukses (42 rute), 76 tes lulus, lint & tipe bersih, DB terhubung,
data uji 124 barang**. Satu peringatan terbuka: **14 kerentanan dependensi (audit)**.
Lanjut ke **Fase 1 — Inventaris Fitur & Penelusuran**.
