import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { berhentiBilaGagal, jalankanPg } from "./pg";

/**
 * Cadangkan basis data ke `cadangan/` (hanya membaca; aman untuk produksi).
 * Langkah lengkap: docs/operasional/backup-restore.md
 */
config({ path: ".env.local", quiet: true });
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("BACKUP DIBATALKAN: DATABASE_URL belum diatur.");
  process.exit(1);
}

mkdirSync("cadangan", { recursive: true });
const stempel = new Date().toISOString().replaceAll(":", "-").replace(/\..*$/, "");
const berkas = join("cadangan", `pos-mismada-${stempel}.dump`);

berhentiBilaGagal(
  "BACKUP",
  jalankanPg("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", "--file", berkas], url),
);
console.log(`BACKUP LULUS: ${berkas} (${statSync(berkas).size} byte)`);
