import { eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { requireIzin } from "@/lib/auth/rbac";
import { tolakLiniUmum } from "@/lib/db/lini";
import { barang } from "@/lib/db/schema";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { skemaUbahBarang } from "@/lib/validasi/barang";
import { tolakBarcodeGanda } from "../barcodeGanda";

/**
 * PATCH /api/barang/:id — ubah data barang, termasuk barcode (F02 / FR-02).
 *
 * Harga diubah lewat `/harga` (BR-01). Stok sengaja TIDAK bisa diubah di sini:
 * stok barang yang sudah ada hanya berubah lewat penerimaan (FR-06) atau opname
 * yang disetujui (BR-08).
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const sesi = await requireIzin(SUMBER_DAYA.MASTER_BARANG, "ubah");
    const db = butuhDb();

    const idBarang = Number((await ctx.params).id);
    if (!Number.isInteger(idBarang) || idBarang <= 0) {
      throw new GalatHttp(400, "id_tidak_valid", "ID barang tidak valid.");
    }
    const isi = skemaUbahBarang.parse(await bacaJson(req));

    const [lama] = await db.select().from(barang).where(eq(barang.idBarang, idBarang));
    if (!lama) throw new GalatHttp(404, "barang_tidak_ada", "Barang tidak ditemukan.");

    await tolakBarcodeGanda(db, isi.kodeBarcode ?? null, idBarang);
    await tolakLiniUmum(db, isi.idLini);

    const baru = {
      kodeBarcode: isi.kodeBarcode ?? null,
      namaBarang: isi.namaBarang,
      idLini: isi.idLini,
      satuan: isi.satuan,
      stokMinimum: String(isi.stokMinimum),
      cepatRusak: isi.cepatRusak,
      favorit: isi.favorit ?? lama.favorit,
    };
    await db.update(barang).set(baru).where(eq(barang.idBarang, idBarang));

    const perubahan = (Object.keys(baru) as (keyof typeof baru)[])
      .filter((k) =>
        k === "stokMinimum" ? Number(lama[k]) !== Number(baru[k]) : lama[k] !== baru[k],
      )
      .map((k) => `${k} ${lama[k] ?? "-"} -> ${baru[k] ?? "-"}`);

    await catatAktivitas(db, {
      idPengguna: sesi.idPengguna,
      aksi: "ubah_barang",
      objek: `barang#${idBarang}`,
      detail: perubahan.join("; ") || "tidak ada perubahan",
    });

    return Response.json({ barang: { idBarang, ...baru, stokMinimum: isi.stokMinimum } });
  } catch (galat) {
    return responsGalat(galat);
  }
}
