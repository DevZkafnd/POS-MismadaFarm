import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";

const akar = process.cwd();
const ekstensiBoleh = new Set([".ts", ".tsx", ".js", ".json", ".md", ".sql", ".env", ".example"]);
const dikecualikan = new Set([
  ".git",
  "node_modules",
  ".next",
  "docs/bukti",
  ".env.local",
  ".env.example",
]);
const temuan: string[] = [];

function telusuri(direktori: string): void {
  for (const nama of readdirSync(direktori)) {
    const jalur = join(direktori, nama);
    const rel = relative(akar, jalur).replaceAll("\\", "/");
    if ([...dikecualikan].some((bagian) => rel === bagian || rel.startsWith(`${bagian}/`))) continue;

    const stat = statSync(jalur);
    if (stat.isDirectory()) {
      telusuri(jalur);
      continue;
    }

    if (nama === ".env.local") continue;

    const titik = jalur.lastIndexOf(".");
    const ekstensinya = titik >= 0 ? jalur.slice(titik) : "";
    if (!ekstensiBoleh.has(ekstensinya) && !nama.toLowerCase().startsWith(".env")) continue;

    const isi = readFileSync(jalur, "utf8");
    if (/postgres(?:ql)?:\/\/[^:\s]+:[^@\s]+@/i.test(isi)) {
      temuan.push(`${rel}: ditemukan pola URL database yang memuat kredensial`);
    }
    const assignment = isi.match(/SESSION_SECRET\s*=\s*(.+)/i);
    if (
      assignment &&
      !/example|ganti|placeholder|dummy|<|>/i.test(assignment[1])
    ) {
      temuan.push(`${rel}: ditemukan nilai SESSION_SECRET`);
    }
  }
}

telusuri(akar);

if (!existsSync(join(akar, ".env.example"))) {
  temuan.push(".env.example: berkas contoh environment tidak ditemukan");
}

try {
  execFileSync("git", ["ls-files", "--error-unmatch", ".env.local"], {
    cwd: akar,
    stdio: "ignore",
  });
  temuan.push(".env.local: berkas environment lokal tercatat oleh Git");
} catch {
  // Berkas tidak dilacak; ini adalah kondisi yang diharapkan.
}

if (temuan.length > 0) {
  console.error("PEMERIKSAAN KEAMANAN GAGAL");
  for (const item of temuan) console.error(`- ${item}`);
  process.exit(1);
}

console.log("PEMERIKSAAN KEAMANAN LULUS");
console.log("- Tidak ditemukan pola kredensial database pada file kerja");
console.log("- Tidak ditemukan nilai SESSION_SECRET pada file kerja");
console.log("- .env.local tidak tercatat oleh Git");
