import { type NextRequest, connection } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { butuhSesi, requireIzin } from "@/lib/auth/rbac";
import { detailPenerimaan, detailPenjualan, penerimaanBarang, retur, transaksiPenjualan } from "@/lib/db/schema";
import { JENIS_RETUR, sisaRetur, type JenisRetur } from "@/lib/domain/retur";
import { butuhDb, GalatHttp, responsGalat } from "@/lib/http";

/**
 * GET /api/retur/sumber?jenis=&idBarang= — daftar transaksi asal untuk
 * penelusuran harga (F15 / FR-09, BR-06).
 *
 * - jenis=pelanggan → item penjualan (harga satuan asal).
 * - jenis=pemasok   → item penerimaan (harga beli asal).
 * `sisa` = jumlah yang masih boleh diretur.
 */
export async function GET(req: NextRequest) {
  await connection();
  try {
    await butuhSesi();
    const db = butuhDb();

    const jenis = req.nextUrl.searchParams.get("jenis") as JenisRetur | null;
    const idBarang = Number(req.nextUrl.searchParams.get("idBarang") ?? 0);

    if (!jenis || !JENIS_RETUR.includes(jenis)) {
      throw new GalatHttp(400, "jenis_tidak_valid", "Jenis retur tidak valid.");
    }
    // Sumber retur pemasok memuat harga beli, jadi mengikuti izin retur pemasok.
    await requireIzin(
      jenis === "pemasok" ? SUMBER_DAYA.RETUR_PEMASOK : SUMBER_DAYA.RETUR_PELANGGAN,
      "lihat",
    );
    if (!Number.isInteger(idBarang) || idBarang <= 0) {
      throw new GalatHttp(400, "barang_tidak_valid", "Barang tidak valid.");
    }

    const riwayat = await db
      .select({
        idDetailPenjualan: retur.idDetailPenjualan,
        idPenerimaan: retur.idPenerimaan,
        jumlah: sql<number>`sum(${retur.jumlah})::float`,
      })
      .from(retur)
      .where(and(eq(retur.idBarang, idBarang), eq(retur.jenis, jenis)))
      .groupBy(retur.idDetailPenjualan, retur.idPenerimaan);

    if (jenis === "pelanggan") {
      const lalu = new Map(riwayat.map((r) => [r.idDetailPenjualan, Number(r.jumlah)]));
      const sumber = await db
        .select({
          idDetail: detailPenjualan.idDetail,
          noTransaksi: transaksiPenjualan.noTransaksi,
          waktu: transaksiPenjualan.waktu,
          hargaSatuan: detailPenjualan.hargaSatuan,
          jumlah: detailPenjualan.jumlah,
        })
        .from(detailPenjualan)
        .innerJoin(transaksiPenjualan, eq(detailPenjualan.idTransaksi, transaksiPenjualan.idTransaksi))
        .where(
          and(
            eq(detailPenjualan.idBarang, idBarang),
            eq(transaksiPenjualan.statusTransaksi, "aktif"),
          ),
        )
        .orderBy(desc(transaksiPenjualan.waktu))
        .limit(20);

      return Response.json({
        sumber: sumber.map((s) => ({
          idDetailPenjualan: s.idDetail,
          label: `${s.noTransaksi} · ${s.waktu.toISOString().slice(0, 10)}`,
          hargaSatuan: s.hargaSatuan,
          jumlah: Number(s.jumlah),
          sisa: sisaRetur(Number(s.jumlah), lalu.get(s.idDetail) ?? 0),
        })),
      });
    }

    const sumber = await db
      .select({
        idPenerimaan: detailPenerimaan.idPenerimaan,
        idDetail: detailPenerimaan.idDetail,
        tanggal: penerimaanBarang.tanggal,
        hargaBeli: detailPenerimaan.hargaBeli,
        jumlah: detailPenerimaan.jumlah,
      })
      .from(detailPenerimaan)
      .innerJoin(penerimaanBarang, eq(detailPenerimaan.idPenerimaan, penerimaanBarang.idPenerimaan))
      .where(eq(detailPenerimaan.idBarang, idBarang))
      .orderBy(desc(penerimaanBarang.tanggal), desc(detailPenerimaan.idDetail))
      .limit(20);

    const lalu = new Map(riwayat.map((r) => [r.idPenerimaan, Number(r.jumlah)]));
    // Barang yang sama bisa muncul dua baris dalam satu penerimaan.
    const diterima = new Map<number, number>();
    for (const s of sumber) {
      diterima.set(s.idPenerimaan, (diterima.get(s.idPenerimaan) ?? 0) + Number(s.jumlah));
    }
    return Response.json({
      sumber: sumber.map((s) => ({
        idPenerimaan: s.idPenerimaan,
        label: `Terima #${s.idPenerimaan} · ${s.tanggal}`,
        hargaBeli: s.hargaBeli,
        jumlah: Number(s.jumlah),
        sisa: sisaRetur(diterima.get(s.idPenerimaan) ?? 0, lalu.get(s.idPenerimaan) ?? 0),
      })),
    });
  } catch (galat) {
    return responsGalat(galat);
  }
}
