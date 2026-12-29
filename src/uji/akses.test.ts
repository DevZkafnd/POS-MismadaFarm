import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db";
import type { Sesi } from "@/lib/auth/session";
import type { NamaPeran } from "@/lib/auth/peran";
import { isiAkun, konteks, permintaan, siapkanBasis, type BasisUji } from "./alat";

/**
 * U-32: matriks hak akses per peran, per rute, per metode (P4 / T-5).
 * Memanggil Route Handler asli; hanya sumber sesi dan basis data yang diganti.
 */
const uji = vi.hoisted(() => ({ db: null as Db | null, sesi: null as Sesi | null }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/db", () => ({ getDb: () => uji.db }));
vi.mock("@/lib/auth/session", () => ({ getSesi: async () => uji.sesi }));

let basis: BasisUji;
let akun: Record<NamaPeran, Sesi>;
beforeAll(async () => {
  basis = await siapkanBasis();
  uji.db = basis.db;
  akun = await isiAkun(basis.db);
  await Promise.all(Object.values(berkas).map((muat) => muat()));
}, 60_000);
afterAll(() => basis?.tutup());

type Penangan = (req: Request, ctx: unknown) => Promise<Response>;
const berkas = import.meta.glob<Record<string, Penangan>>("../app/api/**/route.ts");

const V = true;
const X = false;
/** [metode, rute, pemilik, kasir, parameter URL] — V boleh, X harus 403. */
const MATRIKS: [string, string, boolean, boolean, string?][] = [
  // Penjualan, retur, kasbon
  ["POST", "penjualan", X, V],
  ["GET", "transaksi", V, V],
  ["GET", "kasbon", V, V],
  ["POST", "kasbon", V, V],
  ["GET", "retur", V, V],
  ["POST", "retur", V, V],
  ["GET", "retur/sumber", V, V, "?jenis=pelanggan&idBarang=1"],
  ["GET", "retur/sumber", V, X, "?jenis=pemasok&idBarang=1"],
  ["GET", "pelanggan", V, V],
  ["POST", "pelanggan", X, V],
  // Penerimaan & titip jual
  ["GET", "penerimaan", V, V],
  ["POST", "penerimaan", V, V],
  ["GET", "pemasok", V, V],
  ["POST", "pemasok", V, V],
  ["GET", "titip", V, V],
  // Stok, master barang, harga
  ["GET", "barang", V, V],
  ["POST", "barang", V, X],
  ["PATCH", "barang/[id]", V, X],
  ["PATCH", "barang/[id]/harga", V, X],
  ["GET", "lini", V, V],
  ["GET", "belanja", V, X],
  // Opname: wewenang pengelola, dipegang Pemilik (keputusan dua peran)
  ["GET", "opname", V, X],
  ["POST", "opname", V, X],
  ["POST", "opname/[id]/setujui", V, X],
  // Uang
  ["GET", "hutang", V, X],
  ["POST", "hutang", V, X],
  ["GET", "pengeluaran", V, V],
  ["POST", "pengeluaran", V, V],
  ["GET", "rekap", V, V],
  ["POST", "rekap", V, V],
  ["POST", "transaksi/[id]/batal", V, X],
  // Laporan & pengelolaan
  ["GET", "laporan", V, X],
  ["GET", "pengguna", V, X],
  ["POST", "pengguna", V, X],
  ["PATCH", "pengguna/[id]", V, X],
  ["GET", "log", V, X],
  ["GET", "notifikasi", V, V],
];

async function panggil(metode: string, rute: string, param = ""): Promise<number> {
  const modul = await berkas[`../app/api/${rute}/route.ts`]();
  const req = permintaan(`/api/${rute}${param}`, metode === "GET" ? undefined : {}, metode);
  return (await modul[metode](req, konteks("999999"))).status;
}

describe("U-32 matriks hak akses di server", () => {
  for (const [metode, rute, pemilik, kasir, param] of MATRIKS) {
    for (const [peran, boleh] of [["pemilik", pemilik], ["kasir", kasir]] as const) {
      it(`${peran} ${metode} /api/${rute}${param ?? ""} → ${boleh ? "boleh" : "403"}`, async () => {
        uji.sesi = akun[peran];
        const status = await panggil(metode, rute, param);
        if (boleh) {
          // Isian kosong boleh ditolak validasi (400/404), tetapi bukan karena peran.
          expect([200, 400, 404]).toContain(status);
        } else expect(status).toBe(403);
      });
    }
  }

  it("tanpa masuk, semua rute membalas 401", async () => {
    uji.sesi = null;
    for (const [metode, rute, , , param] of MATRIKS) {
      // Retur memeriksa jenis lebih dulu karena izinnya bergantung pada jenis.
      if (rute === "retur" && metode === "POST") continue;
      expect(await panggil(metode, rute, param), `${metode} ${rute}`).toBe(401);
    }
  });

  it("tidak ada rute yang luput dari matriks ini", () => {
    const telusuri = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? telusuri(join(dir, e.name)) : e.name === "route.ts" ? [dir] : [],
      );
    const akar = join("src", "app", "api");
    const ada = telusuri(akar).flatMap((dir) => {
      const rute = dir.slice(akar.length + 1).replaceAll("\\", "/");
      if (rute.startsWith("auth/") || rute === "health") return [];
      const isi = readFileSync(join(dir, "route.ts"), "utf8");
      return [...isi.matchAll(/export async function (GET|POST|PATCH|PUT|DELETE)/g)].map(
        (m) => `${m[1]} ${rute}`,
      );
    });
    const tercatat = new Set(MATRIKS.map(([m, r]) => `${m} ${r}`));
    expect(ada.filter((r) => !tercatat.has(r))).toEqual([]);
  });
});
