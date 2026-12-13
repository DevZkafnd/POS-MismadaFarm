import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { hashPin } from "@/lib/auth/password";
import { requireIzin } from "@/lib/auth/rbac";
import { pengguna, peran } from "@/lib/db/schema";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { skemaPenggunaBaru } from "@/lib/validasi/pengguna";

/**
 * Kelola pengguna (UC17). Hanya Pemilik yang boleh membuka (Tabel 4.10).
 * PIN 6 angka selalu disimpan sebagai hash (NFR-03).
 */

/** GET /api/pengguna — daftar akun (tanpa hash PIN). */
export async function GET() {
  await connection();
  try {
    await requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "lihat");
    const db = butuhDb();

    const daftar = await db
      .select({
        idPengguna: pengguna.idPengguna,
        nama: pengguna.nama,
        username: pengguna.username,
        aktif: pengguna.aktif,
        peran: peran.namaPeran,
      })
      .from(pengguna)
      .innerJoin(peran, eq(pengguna.idPeran, peran.idPeran))
      .orderBy(asc(pengguna.idPengguna));

    return Response.json({ pengguna: daftar });
  } catch (galat) {
    return responsGalat(galat);
  }
}

/** POST /api/pengguna — tambah akun baru. */
export async function POST(req: Request) {
  try {
    const sesi = await requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "ubah");
    const db = butuhDb();
    const isi = skemaPenggunaBaru.parse(await bacaJson(req));

    const [sudahAda] = await db
      .select({ idPengguna: pengguna.idPengguna })
      .from(pengguna)
      .where(eq(pengguna.username, isi.username));
    if (sudahAda) {
      throw new GalatHttp(409, "username_terpakai", "Username sudah dipakai. Pilih yang lain.");
    }

    const [barisPeran] = await db
      .select({ idPeran: peran.idPeran })
      .from(peran)
      .where(eq(peran.namaPeran, isi.peran));
    if (!barisPeran) {
      throw new GalatHttp(400, "peran_tidak_ada", "Peran tidak dikenali.");
    }

    const passwordHash = await hashPin(isi.pin);
    const [baru] = await db
      .insert(pengguna)
      .values({
        nama: isi.nama,
        username: isi.username,
        passwordHash,
        idPeran: barisPeran.idPeran,
        aktif: true,
      })
      .returning({ idPengguna: pengguna.idPengguna });

    await catatAktivitas(db, {
      idPengguna: sesi.idPengguna,
      aksi: "tambah_pengguna",
      objek: `pengguna#${baru.idPengguna}`,
      detail: `${isi.nama} (${isi.username}) sebagai ${isi.peran}`,
    });

    return Response.json({ idPengguna: baru.idPengguna }, { status: 201 });
  } catch (galat) {
    return responsGalat(galat);
  }
}
