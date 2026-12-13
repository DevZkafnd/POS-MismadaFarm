import postgres from "postgres";
import { config } from "dotenv";

// Load .env.local manual (sama seperti scripts/init-schema.ts).
config({ path: ".env.local" });

/**
 * Migrasi sekali jalan (idempoten) untuk perubahan "favorit" → "katalog":
 *
 * 1. Baris `detail_penjualan` dengan jalur_input 'favorit' diubah menjadi 'katalog'.
 * 2. CHECK constraint jalur_input diganti menjadi ('scan','katalog','manual').
 * 3. Kolom `barang.favorit` beserta indeks `ix_barang_favorit` dihapus
 *    (fitur favorit diganti pemilihan item katalog manual di layar Jual).
 *
 * Aman dijalankan berulang kali.
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tidak diatur");

  const sql = postgres(url, { max: 1 });
  try {
    await sql.begin(async (tx) => {
      // 1. Lepas CHECK lama dulu (masih memuat 'favorit') agar baris boleh diubah.
      const lama = await tx`
        SELECT conname FROM pg_constraint
        WHERE conrelid = 'detail_penjualan'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) LIKE '%favorit%'
      `;
      for (const baris of lama) {
        await tx`ALTER TABLE detail_penjualan DROP CONSTRAINT ${tx(baris.conname)}`;
        console.log(`CHECK lama dihapus: ${baris.conname}`);
      }
      await tx`ALTER TABLE detail_penjualan DROP CONSTRAINT IF EXISTS detail_penjualan_jalur_input_check`;

      // 2. Pindahkan nilai lama lalu pasang CHECK baru.
      const dipindah = await tx`
        UPDATE detail_penjualan SET jalur_input = 'katalog' WHERE jalur_input = 'favorit'
      `;
      console.log(`Baris detail_penjualan dipindah favorit→katalog: ${dipindah.count}`);
      await tx`ALTER TABLE detail_penjualan ADD CONSTRAINT detail_penjualan_jalur_input_check CHECK (jalur_input IN ('scan','katalog','manual'))`;
      console.log("CHECK baru dipasang: jalur_input IN ('scan','katalog','manual')");

      // 3. Hapus kolom & indeks favorit.
      await tx`DROP INDEX IF EXISTS ix_barang_favorit`;
      await tx`ALTER TABLE barang DROP COLUMN IF EXISTS favorit`;
      console.log("Kolom barang.favorit & indeks ix_barang_favorit dihapus");
    });
    console.log("✓ Migrasi katalog selesai");
  } catch (err) {
    console.error("Gagal migrasi:", err);
    throw err;
  } finally {
    await sql.end();
  }
}

main();
