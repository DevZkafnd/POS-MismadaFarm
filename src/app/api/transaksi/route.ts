import { connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { requireIzin } from "@/lib/auth/rbac";
import { pelanggan, pengguna, transaksiPenjualan } from "@/lib/db/schema";
import { butuhDb, responsGalat } from "@/lib/http";

/**
 * GET /api/transaksi — daftar penjualan terbaru (F03 / FR-03, BR-13).
 *
 * Transaksi yang sudah dibatalkan tetap tampil (tidak pernah dihapus) beserta
 * status dan alasannya. Pemilik berhak "lihat" penjualan; Kasir & Penerus Usaha
 * berhak penuh.
 */
export async function GET() {
  await connection();
  try {
    await requireIzin(SUMBER_DAYA.PENJUALAN, "lihat");
    const db = butuhDb();

    const daftar = await db
      .select({
        idTransaksi: transaksiPenjualan.idTransaksi,
        noTransaksi: transaksiPenjualan.noTransaksi,
        waktu: transaksiPenjualan.waktu,
        metode: transaksiPenjualan.metode,
        total: transaksiPenjualan.total,
        statusTransaksi: transaksiPenjualan.statusTransaksi,
        alasanBatal: transaksiPenjualan.alasanBatal,
        namaKasir: pengguna.nama,
        namaPelanggan: pelanggan.nama,
      })
      .from(transaksiPenjualan)
      .innerJoin(pengguna, eq(transaksiPenjualan.idKasir, pengguna.idPengguna))
      .leftJoin(pelanggan, eq(transaksiPenjualan.idPelanggan, pelanggan.idPelanggan))
      .orderBy(desc(transaksiPenjualan.waktu))
      .limit(200);

    return Response.json({ transaksi: daftar });
  } catch (galat) {
    return responsGalat(galat);
  }
}
