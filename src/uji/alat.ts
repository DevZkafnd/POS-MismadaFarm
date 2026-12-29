import { readFile } from "node:fs/promises";
import type { NextRequest } from "next/server";
import { sql, type SQL } from "drizzle-orm";
import type { Db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import type { Sesi } from "@/lib/auth/session";
import type { NamaPeran } from "@/lib/auth/peran";

/**
 * Alat uji integrasi: Route Handler ASLI dijalankan terhadap PostgreSQL sungguhan
 * dengan `mismada_farm_schema.sql` apa adanya (view dan trigger ikut diuji).
 *
 * Bawaannya PGlite (PostgreSQL tertanam di memori), sehingga `npm test` tidak
 * butuh server dan tidak pernah menyentuh DATABASE_URL. Untuk menguji di server
 * PostgreSQL lokal, isi UJI_DATABASE_URL; alamat selain komputer ini ditolak.
 */
export type BasisUji = { db: Db; tutup: () => Promise<void>; server: boolean };

export async function siapkanBasis(): Promise<BasisUji> {
  const skema = await readFile("mismada_farm_schema.sql", "utf8");
  const url = process.env.UJI_DATABASE_URL;

  if (url) {
    const host = new URL(url).hostname;
    if (host !== "127.0.0.1" && host !== "localhost") {
      throw new Error("UJI_DATABASE_URL harus menunjuk basis data di komputer ini.");
    }
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const nama = `uji_${process.pid}_${Date.now()}`;
    const admin = postgres(url, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE SCHEMA ${nama}`);
    const klien = postgres(url, {
      max: 4,
      prepare: false,
      onnotice: () => {},
      connection: { search_path: nama },
    });
    await klien.unsafe(skema).simple();
    return {
      db: drizzle(klien, { schema }),
      server: true,
      tutup: async () => {
        await klien.end();
        await admin.unsafe(`DROP SCHEMA ${nama} CASCADE`);
        await admin.end();
      },
    };
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const klien = new PGlite();
  await klien.exec(skema);
  return {
    db: drizzle(klien, { schema }) as unknown as Db,
    server: false,
    tutup: () => klien.close(),
  };
}

/** Jalankan SQL dan kembalikan baris pertama. */
export async function satu<T = Record<string, unknown>>(db: Db, q: SQL): Promise<T> {
  const hasil = (await db.execute(q)) as unknown as T[] | { rows: T[] };
  return (Array.isArray(hasil) ? hasil : hasil.rows)[0];
}

export async function isiAkun(db: Db): Promise<Record<NamaPeran, Sesi>> {
  const buat = async (peran: NamaPeran): Promise<Sesi> => {
    const { id } = await satu<{ id: number }>(
      db,
      sql`INSERT INTO pengguna (nama, username, password_hash, id_peran)
          SELECT ${peran}, ${peran}, 'bukan-hash', id_peran FROM peran WHERE nama_peran = ${peran}
          RETURNING id_pengguna AS id`,
    );
    return { idPengguna: Number(id), nama: peran, username: peran, peran, kedaluwarsa: 9e9 };
  };
  return { pemilik: await buat("pemilik"), kasir: await buat("kasir") };
}

export function permintaan(jalur: string, isi?: unknown, method?: string): NextRequest {
  const url = `http://uji.lokal${jalur}`;
  const req = new Request(url, {
    method: method ?? (isi === undefined ? "GET" : "POST"),
    body: isi === undefined ? undefined : JSON.stringify(isi),
  });
  return Object.assign(req, { nextUrl: new URL(url) }) as unknown as NextRequest;
}

export const konteks = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) });
