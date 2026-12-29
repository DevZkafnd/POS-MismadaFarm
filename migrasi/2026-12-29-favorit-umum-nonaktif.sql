-- Migrasi 29 Desember 2026 (D-02, D-07, D-09). Pembatalan: berkas *.batal.sql.
--
-- Hanya MENAMBAH kolom dan satu baris lini, jadi aplikasi versi lama tetap
-- berjalan sesudahnya. JALANKAN SEBELUM men-deploy kode yang memakainya.
-- Aman dijalankan berulang. Tidak menyentuh trigger, view, atau data yang ada.

-- D-02: penanda favorit (FR-02, BR-02).
ALTER TABLE barang ADD COLUMN IF NOT EXISTS favorit BOOLEAN NOT NULL DEFAULT FALSE;

-- D-07: menonaktifkan tanpa menghapus. Baris nonaktif tidak tampil dan tidak dihitung.
ALTER TABLE barang      ADD COLUMN IF NOT EXISTS aktif BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE pemasok     ADD COLUMN IF NOT EXISTS aktif BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE pelanggan   ADD COLUMN IF NOT EXISTS aktif BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE pengeluaran ADD COLUMN IF NOT EXISTS aktif BOOLEAN NOT NULL DEFAULT TRUE;

-- D-09: lini khusus pengeluaran yang tidak bisa dipisah (BR-10).
INSERT INTO lini_usaha (nama_lini) VALUES ('Umum') ON CONFLICT (nama_lini) DO NOTHING;

SELECT nama_lini AS lini_tersedia FROM lini_usaha ORDER BY id_lini;
