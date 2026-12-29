/**
 * Jalankan satu berkas SQL sebagai SATU transaksi.
 *
 *   npm run sql -- migrasi/berkas.sql            # coba saja, lalu dibatalkan
 *   npm run sql -- migrasi/berkas.sql --simpan   # benar-benar disimpan
 *
 * Memakai DATABASE_URL (dari lingkungan atau .env.local). Alamatnya tidak dicetak.
 */
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local", quiet: true });

class Dibatalkan extends Error {}

async function main() {
  const berkas = process.argv.slice(2).find((a) => !a.startsWith("--"));
  const simpan = process.argv.includes("--simpan");
  const url = process.env.DATABASE_URL;
  if (!berkas) throw new Error("Sebutkan berkas SQL yang akan dijalankan.");
  if (!url) throw new Error("DATABASE_URL belum diatur.");

  const isi = await readFile(berkas, "utf8");
  const lokal = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  console.log(`Basis data : ${lokal ? "komputer ini" : "SERVER JARAK JAUH (kemungkinan produksi)"}`);
  console.log(`Berkas     : ${berkas}`);

  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await sql.begin(async (tx) => {
      const hasil = (await tx.unsafe(isi).simple()) as unknown as Record<string, unknown>[][];
      for (const baris of hasil) if (baris.length > 0) console.table([...baris]);
      if (!simpan) throw new Dibatalkan();
    });
    console.log("Selesai: perubahan TERSIMPAN.");
  } catch (galat) {
    if (!(galat instanceof Dibatalkan)) throw galat;
    console.log("Percobaan berhasil dan DIBATALKAN. Tambahkan --simpan untuk menyimpan.");
  } finally {
    await sql.end();
  }
}

main().catch((galat: Error) => {
  console.error("GAGAL, tidak ada yang berubah:", galat.message);
  process.exit(1);
});
