import { type NextRequest, connection } from "next/server";
import { desc, eq } from "drizzle-orm";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { requireIzin } from "@/lib/auth/rbac";
import {
  barang,
  detailPenerimaan,
  hutangPemasok,
  pemasok,
  penerimaanBarang,
  riwayatHarga,
  stokBatch,
  titipJual,
} from "@/lib/db/schema";
import { galatHargaBeli } from "@/lib/domain/harga";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { skemaPenerimaan } from "@/lib/validasi/penerimaan";
import { tanggalJakarta } from "@/lib/waktu";

/**
 * GET /api/penerimaan — daftar penerimaan barang terbaru (F06 / FR-06).
 *
 * Riwayat barang masuk untuk Pemilik dan Kasir.
 */
export async function GET(req: NextRequest) {
  await connection();
  try {
    await requireIzin(SUMBER_DAYA.PENERIMAAN, "lihat");
    const db = butuhDb();

    const limitDiminta = Number(req.nextUrl.searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(limitDiminta) ? Math.min(Math.max(limitDiminta, 1), 200) : 50;

    const daftar = await db
      .select({
        idPenerimaan: penerimaanBarang.idPenerimaan,
        tanggal: penerimaanBarang.tanggal,
        jenis: penerimaanBarang.jenis,
        total: penerimaanBarang.total,
        namaPemasok: pemasok.nama,
      })
      .from(penerimaanBarang)
      .innerJoin(pemasok, eq(penerimaanBarang.idPemasok, pemasok.idPemasok))
      .orderBy(desc(penerimaanBarang.tanggal), desc(penerimaanBarang.idPenerimaan))
      .limit(limit);

    return Response.json({ penerimaan: daftar });
  } catch (galat) {
    return responsGalat(galat);
  }
}

/**
 * POST /api/penerimaan — catat penerimaan barang dari pemasok (F06 / FR-06).
 *
 * - tunai   : barang dibayar langsung.
 * - kredit  : membuat entri `hutang_pemasok` (tampilan menyusul Minggu 3).
 * - titipan : membuat `stok_batch` bermilik 'titipan' + baris `titip_jual` (BR-07).
 *
 * Setiap barang yang diterima menambah satu baris `stok_batch` beserta tanggal
 * kedaluwarsa (bahan FEFO, BR-03) dan memperbarui harga beli terakhir master.
 * Semua langkah dalam satu transaksi basis data.
 */
export async function POST(req: Request) {
  try {
    const sesi = await requireIzin(SUMBER_DAYA.PENERIMAAN, "ubah");
    const db = butuhDb();
    const isi = skemaPenerimaan.parse(await bacaJson(req));

    const hasil = await db.transaction(async (tx) => {
      const [supplier] = await tx.select().from(pemasok).where(eq(pemasok.idPemasok, isi.idPemasok));
      if (!supplier) {
        throw new GalatHttp(404, "pemasok_tidak_ada", "Pemasok tidak ditemukan.");
      }

      const total = isi.items.reduce(
        (t, item) => t + Math.round(item.hargaBeli * item.jumlah),
        0,
      );

      const [terima] = await tx
        .insert(penerimaanBarang)
        .values({
          idPemasok: isi.idPemasok,
          tanggal: tanggalJakarta(),
          jenis: isi.jenis,
          idPenerima: sesi.idPengguna,
          total,
        })
        .returning();

      for (const item of isi.items) {
        const [master] = await tx.select().from(barang).where(eq(barang.idBarang, item.idBarang));
        if (!master) {
          throw new GalatHttp(404, "barang_tidak_ada", `Barang #${item.idBarang} tidak ditemukan.`);
        }
        const tolak = galatHargaBeli(master.tipe, item.hargaBeli);
        if (tolak) throw new GalatHttp(400, "harga_kosong", `${master.namaBarang}: ${tolak}.`);

        const [detail] = await tx
          .insert(detailPenerimaan)
          .values({
            idPenerimaan: terima.idPenerimaan,
            idBarang: item.idBarang,
            jumlah: String(item.jumlah),
            hargaBeli: item.hargaBeli,
            tglKedaluwarsa: item.tglKedaluwarsa ?? null,
          })
          .returning();

        // Jasa tidak menambah stok (BR-11).
        if (master.tipe === "barang") {
          await tx.insert(stokBatch).values({
            idBarang: item.idBarang,
            idDetailPenerimaan: detail.idDetail,
            jumlahSisa: String(item.jumlah),
            tglKedaluwarsa: item.tglKedaluwarsa ?? null,
            statusMilik: isi.jenis === "titipan" ? "titipan" : "sendiri",
            idPemasok: isi.idPemasok,
          });
        }

        // BR-01: harga beli yang berubah menambah riwayat, tidak hanya menimpa master.
        if (master.hargaBeliTerakhir !== item.hargaBeli) {
          await tx.insert(riwayatHarga).values({
            idBarang: item.idBarang,
            hargaJual: master.hargaJualAktif,
            hargaBeli: item.hargaBeli,
            diubahOleh: sesi.idPengguna,
          });
          await tx
            .update(barang)
            .set({ hargaBeliTerakhir: item.hargaBeli })
            .where(eq(barang.idBarang, item.idBarang));
        }

        if (isi.jenis === "titipan") {
          await tx.insert(titipJual).values({
            idPemasok: isi.idPemasok,
            idBarang: item.idBarang,
            tglTitip: tanggalJakarta(),
            jumlahTitip: String(item.jumlah),
            hargaTitip: item.hargaBeli,
            idPencatat: sesi.idPengguna,
          });
        }
      }

      if (isi.jenis === "kredit") {
        await tx.insert(hutangPemasok).values({
          idPenerimaan: terima.idPenerimaan,
          idPemasok: isi.idPemasok,
          saldo: total,
          jatuhTempo: isi.jatuhTempo ?? null,
          status: "belum",
        });
      }

      return { idPenerimaan: terima.idPenerimaan, total };
    });

    await catatAktivitas(db, {
      idPengguna: sesi.idPengguna,
      aksi: "penerimaan",
      objek: `penerimaan#${hasil.idPenerimaan}`,
      detail: `${isi.items.length} item; jenis ${isi.jenis}; total ${hasil.total}`,
    });

    return Response.json({ idPenerimaan: hasil.idPenerimaan, total: hasil.total, jenis: isi.jenis });
  } catch (galat) {
    return responsGalat(galat);
  }
}
