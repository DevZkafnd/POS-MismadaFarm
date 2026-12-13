import { and, eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { requireIzin } from "@/lib/auth/rbac";
import {
  barang,
  detailPenjualan,
  pelunasanPiutang,
  piutang,
  rekapHarian,
  stokBatch,
  transaksiPenjualan,
} from "@/lib/db/schema";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { polaUuidTransaksi, skemaPembatalan } from "@/lib/validasi/pembatalan";

/**
 * POST /api/transaksi/:id/batal — batalkan transaksi penjualan (BR-13 / FR-17).
 *
 * Hanya peran Penerus Usaha yang boleh membatalkan, WAJIB memakai alasan, dan
 * transaksi TIDAK dihapus — hanya berubah status menjadi "dibatalkan".
 *
 * Efek pembatalan dalam SATU transaksi basis data:
 * - status transaksi → "dibatalkan" + alasan + pencatat + waktu;
 * - stok barang dikembalikan (batch penyesuaian baru);
 * - piutang kasbon dikembalikan (dihapus) bila belum ada pelunasan.
 *
 * DITOLAK bila rekap hari itu sudah dikunci (jawaban pemilik: "Tidak boleh").
 * Laporan sudah otomatis mengabaikan transaksi berstatus "dibatalkan".
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const sesi = await requireIzin(SUMBER_DAYA.PEMBATALAN, "ubah");
    const db = butuhDb();
    const isi = skemaPembatalan.parse(await bacaJson(req));

    const { id } = await ctx.params;
    if (!polaUuidTransaksi.test(id)) {
      throw new GalatHttp(400, "id_tidak_valid", "ID transaksi tidak valid.");
    }

    const hasil = await db.transaction(async (tx) => {
      const [transaksi] = await tx
        .select()
        .from(transaksiPenjualan)
        .where(eq(transaksiPenjualan.idTransaksi, id));

      if (!transaksi) {
        throw new GalatHttp(404, "transaksi_tidak_ada", "Transaksi tidak ditemukan.");
      }
      if (transaksi.statusTransaksi === "dibatalkan") {
        throw new GalatHttp(400, "sudah_dibatalkan", "Transaksi ini sudah dibatalkan.");
      }

      // BR-09: rekap hari itu yang sudah dikunci memblokir pembatalan.
      const tanggal = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
        transaksi.waktu,
      );
      const [rekap] = await tx
        .select({ idRekap: rekapHarian.idRekap, statusKunci: rekapHarian.statusKunci })
        .from(rekapHarian)
        .where(and(eq(rekapHarian.tanggal, tanggal), eq(rekapHarian.statusKunci, true)));

      if (rekap) {
        throw new GalatHttp(
          400,
          "rekap_terkunci",
          "Rekap hari itu sudah dikunci. Transaksi tidak bisa dibatalkan.",
        );
      }

      await tx
        .update(transaksiPenjualan)
        .set({
          statusTransaksi: "dibatalkan",
          alasanBatal: isi.alasan,
          dibatalkanOleh: sesi.idPengguna,
          dibatalkanPada: new Date(),
        })
        .where(eq(transaksiPenjualan.idTransaksi, id));

      // Kembalikan stok: hanya barang (jasa tidak pernah mengurangi stok, BR-11).
      const baris = await tx
        .select({
          idBarang: detailPenjualan.idBarang,
          jumlah: detailPenjualan.jumlah,
          tipe: barang.tipe,
        })
        .from(detailPenjualan)
        .innerJoin(barang, eq(detailPenjualan.idBarang, barang.idBarang))
        .where(eq(detailPenjualan.idTransaksi, id));

      let stokDikembalikan = 0;
      for (const b of baris) {
        // innerJoin menjamin idBarang ada; jasa tidak menambah stok (BR-11).
        if (b.idBarang === null || b.tipe !== "barang") continue;
        await tx.insert(stokBatch).values({
          idBarang: b.idBarang,
          jumlahSisa: b.jumlah,
          statusMilik: "sendiri",
        });
        stokDikembalikan += 1;
      }

      // Kembalikan saldo kasbon: hapus piutang bila belum ada pelunasan.
      const [p] = await tx.select().from(piutang).where(eq(piutang.idTransaksi, id));
      let kasbonDikembalikan = false;
      if (p) {
        const pelunasan = await tx
          .select({ id: pelunasanPiutang.idPelunasan })
          .from(pelunasanPiutang)
          .where(eq(pelunasanPiutang.idPiutang, p.idPiutang));
        if (pelunasan.length > 0) {
          throw new GalatHttp(
            400,
            "kasbon_ada_pelunasan",
            "Kasbon transaksi ini sudah ada pelunasan. Selesaikan dulu sebelum membatalkan.",
          );
        }
        await tx.delete(piutang).where(eq(piutang.idPiutang, p.idPiutang));
        kasbonDikembalikan = true;
      }

      return {
        noTransaksi: transaksi.noTransaksi,
        total: transaksi.total,
        stokDikembalikan,
        kasbonDikembalikan,
      };
    });

    await catatAktivitas(db, {
      idPengguna: sesi.idPengguna,
      aksi: "batalkan_transaksi",
      objek: `transaksi#${hasil.noTransaksi}`,
      detail: `alasan: ${isi.alasan}; total ${hasil.total}; stok dikembalikan ${hasil.stokDikembalikan} baris${hasil.kasbonDikembalikan ? "; kasbon dikembalikan" : ""}`,
    });

    return Response.json({
      idTransaksi: id,
      noTransaksi: hasil.noTransaksi,
      status: "dibatalkan",
      stokDikembalikan: hasil.stokDikembalikan,
      kasbonDikembalikan: hasil.kasbonDikembalikan,
    });
  } catch (galat) {
    return responsGalat(galat);
  }
}
