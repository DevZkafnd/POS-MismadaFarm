import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";

config({ path: ".env.local" });
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("BACKUP DIBATALKAN: DATABASE_URL belum diatur.");
  process.exit(1);
}

const direktori = join(process.cwd(), "docs", "bukti", "backup");
mkdirSync(direktori, { recursive: true });

const waktu = new Date();
const stamp = waktu.toISOString().replaceAll(":", "-").replace(/\..*$/, "");
const fileBackup = join(direktori, `pos-mismada-${stamp}.dump`);

const hasil = spawnSync("pg_dump", ["--format=custom", "--no-owner", "--dbname", databaseUrl], {
  encoding: "buffer",
});

if (hasil.error) {
  console.error("BACKUP GAGAL: pg_dump tidak tersedia atau tidak dapat dijalankan.");
  process.exit(1);
}
if (hasil.status !== 0) {
  console.error("BACKUP GAGAL: PostgreSQL menolak permintaan backup.");
  process.exit(1);
}

writeFileSync(fileBackup, hasil.stdout);

const manifest = {
  waktu: waktu.toISOString(),
  file: fileBackup,
  ukuranByte: hasil.stdout.length,
  status: "lulus",
  format: "pg_dump custom",
  databaseUrlDicatat: false,
};
writeFileSync(
  join(direktori, `pos-mismada-${stamp}.manifest.json`),
  JSON.stringify(manifest, null, 2),
);

console.log(`BACKUP LULUS: ${fileBackup}`);
