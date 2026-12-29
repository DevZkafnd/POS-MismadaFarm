import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** Cari program PostgreSQL: PG_BIN, folder bawaan Windows, lalu PATH. */
function program(nama: string): string {
  const exe = process.platform === "win32" ? `${nama}.exe` : nama;
  if (process.env.PG_BIN) return join(process.env.PG_BIN, exe);
  const akar = "C:/Program Files/PostgreSQL";
  if (process.platform === "win32" && existsSync(akar)) {
    const versi = readdirSync(akar)
      .filter((v) => existsSync(join(akar, v, "bin", exe)))
      .sort((a, b) => Number(b) - Number(a));
    if (versi[0]) return join(akar, versi[0], "bin", exe);
  }
  return exe;
}

/**
 * Jalankan program PostgreSQL. Alamat basis data dikirim lewat lingkungan proses,
 * bukan argumen, supaya kata sandi tidak terlihat di daftar proses.
 */
export function jalankanPg(nama: string, argumen: string[], url: string): SpawnSyncReturns<Buffer> {
  const u = new URL(url);
  return spawnSync(program(nama), argumen, {
    maxBuffer: 1024 * 1024 * 1024,
    env: {
      ...process.env,
      PGHOST: u.hostname,
      PGPORT: u.port || "5432",
      PGUSER: decodeURIComponent(u.username),
      PGPASSWORD: decodeURIComponent(u.password),
      PGDATABASE: u.pathname.slice(1),
      PGSSLMODE: u.searchParams.get("sslmode") ?? "prefer",
    },
  });
}

export function berhentiBilaGagal(langkah: string, h: SpawnSyncReturns<Buffer>): void {
  if (!h.error && h.status === 0) return;
  console.error(`${langkah} GAGAL: ${h.error?.message ?? h.stderr.toString().trim()}`);
  process.exit(1);
}
