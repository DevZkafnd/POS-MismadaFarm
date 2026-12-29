/**
 * Daftar barang yang harga beli atau harga jualnya masih Rp 0 (D-05, D-06), ke CSV.
 *
 *   npm run daftar:harga-kosong
 *
 * Hanya membaca (transaksi READ ONLY). Hasil di folder cadangan/, yang tidak ikut git.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { config } from "dotenv";
import postgres from "postgres";
import { bikinCsv } from "@/lib/domain/ekspor";

config({ path: ".env.local", quiet: true });

type Baris = { id: number; nama: string; lini: string; satuan: string; jual: number; beli: number; stok: number };

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur.");
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const semua = await sql.begin("read only", async (tx) => {
      return tx<Baris[]>`
        SELECT b.id_barang::int id, b.nama_barang nama, l.nama_lini lini, b.satuan,
               b.harga_jual_aktif::int jual, b.harga_beli_terakhir::int beli, v.stok_total::float8 stok
          FROM barang b
          JOIN lini_usaha l USING (id_lini)
          JOIN v_stok_barang v USING (id_barang)
         WHERE b.tipe = 'barang' AND b.aktif
         ORDER BY l.nama_lini, b.nama_barang`;
    });
    const kosong = semua.filter((b) => b.jual === 0 || b.beli === 0);
    const berkas = "cadangan/harga-belum-lengkap.csv";
    await mkdir("cadangan", { recursive: true });
    const csv = bikinCsv(
      ["ID", "Nama", "Lini", "Satuan", "Harga jual", "Harga beli", "Stok", "Harga jual baru", "Harga beli baru"],
      kosong.map((b) => [b.id, b.nama, b.lini, b.satuan, b.jual, b.beli, b.stok, "", ""]),
    );
    await writeFile(berkas, `\uFEFF${csv}`, "utf8");
    console.log(`Barang aktif        : ${semua.length}`);
    console.log(`Harga beli Rp 0     : ${semua.filter((b) => b.beli === 0).length}`);
    console.log(`Harga jual Rp 0     : ${semua.filter((b) => b.jual === 0).length}`);
    console.log(`Stok 0              : ${semua.filter((b) => b.stok === 0).length}`);
    console.log(`Daftar tersimpan di : ${berkas}`);
  } finally {
    await sql.end();
  }
}

main().catch((galat: Error) => {
  console.error("GAGAL:", galat.message);
  process.exit(1);
});
