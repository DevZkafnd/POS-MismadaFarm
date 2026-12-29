-- Menonaktifkan data uji QA (D-07). TIDAK menghapus apa pun dan bisa dibalik:
-- lihat docs/operasional/persiapan-demo.md bagian 2. Butuh migrasi 2026-12-29.
--
-- Pola: nama berawalan "QA", "Barang QA", "Pemasok QA", atau "Pelanggan QA".
-- Jalankan tanpa --simpan dulu dan BACA daftarnya: nama asli tidak boleh ikut.

SELECT 'barang' AS jenis, id_barang AS id, nama_barang AS nama FROM barang
 WHERE aktif AND nama_barang ~ '^(Barang )?QA'
UNION ALL
SELECT 'pemasok', id_pemasok, nama FROM pemasok WHERE aktif AND nama ~ '^(Pemasok )?QA'
UNION ALL
SELECT 'pelanggan', id_pelanggan, nama FROM pelanggan WHERE aktif AND nama ~ '^(Pelanggan )?QA'
UNION ALL
SELECT 'pengeluaran', id_pengeluaran, kategori FROM pengeluaran
 WHERE aktif AND kategori ~ '^QA'
 ORDER BY 1, 2;

-- Transaksi uji yang masih dihitung: batalkan lewat aplikasi (BR-13), bukan di sini.
SELECT t.no_transaksi, (t.waktu AT TIME ZONE 'Asia/Jakarta')::date::text AS tanggal, t.metode,
       t.total::int AS total,
       CASE WHEN r.status_kunci THEN 'rekap sudah dikunci'
            WHEN EXISTS (SELECT 1 FROM piutang p JOIN pelunasan_piutang b USING (id_piutang)
                          WHERE p.id_transaksi = t.id_transaksi) THEN 'kasbon sudah dibayar'
            ELSE 'bisa dibatalkan' END AS keterangan
  FROM transaksi_penjualan t
  LEFT JOIN pelanggan g ON g.id_pelanggan = t.id_pelanggan
  LEFT JOIN rekap_harian r ON r.tanggal = (t.waktu AT TIME ZONE 'Asia/Jakarta')::date
 WHERE t.status_transaksi <> 'dibatalkan'
   AND (g.nama ~ '^(Pelanggan )?QA'
        OR EXISTS (SELECT 1 FROM detail_penjualan d LEFT JOIN barang b USING (id_barang)
                    WHERE d.id_transaksi = t.id_transaksi
                      AND (b.nama_barang ~ '^(Barang )?QA' OR d.nama_item ~ '^(Barang )?QA')))
 ORDER BY t.waktu;

UPDATE barang      SET aktif = FALSE WHERE aktif AND nama_barang ~ '^(Barang )?QA';
UPDATE pemasok     SET aktif = FALSE WHERE aktif AND nama ~ '^(Pemasok )?QA';
UPDATE pelanggan   SET aktif = FALSE WHERE aktif AND nama ~ '^(Pelanggan )?QA';
UPDATE pengeluaran SET aktif = FALSE WHERE aktif AND kategori ~ '^QA';
