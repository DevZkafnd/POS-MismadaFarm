import { eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { hashPin } from "@/lib/auth/password";
import { requireIzin } from "@/lib/auth/rbac";
import { pengguna, peran } from "@/lib/db/schema";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { skemaUbahPengguna } from "@/lib/validasi/pengguna";

/**
 * PATCH /api/pengguna/:id — ubah akun (UC17): aktif/nonaktif, ganti peran,
 * reset PIN. Hanya Pemilik yang boleh (Tabel 4.10). PIN selalu di-hash.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const sesi = await requireIzin(SUMBER_DAYA.KELOLA_PENGGUNA, "ubah");
    const db = butuhDb();

    const { id } = await ctx.params;
    const idPengguna = Number(id);
    if (!Number.isInteger(idPengguna) || idPengguna <= 0) {
      throw new GalatHttp(400, "id_tidak_valid", "ID pengguna tidak valid.");
    }

    const isi = skemaUbahPengguna.parse(await bacaJson(req));

    const [akun] = await db
      .select()
      .from(pengguna)
      .where(eq(pengguna.idPengguna, idPengguna));
    if (!akun) {
      throw new GalatHttp(404, "pengguna_tidak_ada", "Akun tidak ditemukan.");
    }

    if (isi.aktif === false && idPengguna === sesi.idPengguna) {
      throw new GalatHttp(
        400,
        "tidak_bisa_nonaktif_diri",
        "Anda tidak bisa menonaktifkan akun Anda sendiri.",
      );
    }

    const perubahan: {
      aktif?: boolean;
      idPeran?: number;
      passwordHash?: string;
    } = {};

    if (isi.aktif !== undefined) perubahan.aktif = isi.aktif;

    if (isi.peran !== undefined) {
      const [barisPeran] = await db
        .select({ idPeran: peran.idPeran })
        .from(peran)
        .where(eq(peran.namaPeran, isi.peran));
      if (!barisPeran) {
        throw new GalatHttp(400, "peran_tidak_ada", "Peran tidak dikenali.");
      }
      perubahan.idPeran = barisPeran.idPeran;
    }

    if (isi.pin !== undefined) {
      perubahan.passwordHash = await hashPin(isi.pin);
    }

    await db.update(pengguna).set(perubahan).where(eq(pengguna.idPengguna, idPengguna));

    const keterangan: string[] = [];
    if (perubahan.aktif !== undefined) keterangan.push(perubahan.aktif ? "diaktifkan" : "dinonaktifkan");
    if (isi.peran !== undefined) keterangan.push(`peran → ${isi.peran}`);
    if (isi.pin !== undefined) keterangan.push("PIN direset");

    await catatAktivitas(db, {
      idPengguna: sesi.idPengguna,
      aksi: "ubah_pengguna",
      objek: `pengguna#${idPengguna}`,
      detail: keterangan.join("; ") || "perubahan tersimpan",
    });

    return Response.json({ idPengguna, perubahan: keterangan });
  } catch (galat) {
    return responsGalat(galat);
  }
}
