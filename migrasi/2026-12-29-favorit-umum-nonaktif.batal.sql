-- Pembatalan migrasi 29 Desember 2026.
--
-- Kembalikan aplikasi ke versi lama DULU, baru jalankan ini: versi baru
-- membutuhkan kolom-kolom di bawah. Yang hilang: tanda favorit dan tanda nonaktif.
ALTER TABLE barang      DROP COLUMN IF EXISTS favorit;
ALTER TABLE barang      DROP COLUMN IF EXISTS aktif;
ALTER TABLE pemasok     DROP COLUMN IF EXISTS aktif;
ALTER TABLE pelanggan   DROP COLUMN IF EXISTS aktif;
ALTER TABLE pengeluaran DROP COLUMN IF EXISTS aktif;

-- Lini Umum dibiarkan bila sudah dipakai, supaya pengeluaran tidak hilang.
DELETE FROM lini_usaha l
 WHERE l.nama_lini = 'Umum'
   AND NOT EXISTS (SELECT 1 FROM pengeluaran p WHERE p.id_lini = l.id_lini)
   AND NOT EXISTS (SELECT 1 FROM barang b WHERE b.id_lini = l.id_lini)
   AND NOT EXISTS (SELECT 1 FROM detail_penjualan d WHERE d.id_lini = l.id_lini);
