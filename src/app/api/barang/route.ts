import { type NextRequest, connection } from "next/server";
import { type SQL, and, asc, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
import { butuhSesi, requireIzin } from "@/lib/auth/rbac";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { PERAN } from "@/lib/auth/peran";
import { barang, liniUsaha, riwayatHarga, stokBatch } from "@/lib/db/schema";
import { tolakLiniUmum } from "@/lib/db/lini";
import { bacaJson, butuhDb, GalatHttp, responsGalat } from "@/lib/http";
import { catatAktivitas } from "@/lib/log";
import { skemaBarangBaru } from "@/lib/validasi/barang";
import { tolakBarcodeGanda } from "./barcodeGanda";

/** Pagar atas indeks barcode; jauh di atas jumlah barang warung (±120). */
/** Cek Stok menampilkan semua barang; batas ini hanya pengaman. */
const BATAS_DAFTAR = 1000;
const BATAS_INDEKS = 5000;

/**
 * GET /api/barang?q=&limit= — cari data master barang (F02 / FR-02).
 * GET /api/barang?berbarcode=1 — semua barang berbarcode, untuk indeks pindai
 * di layar Jual (K-01).
 * GET /api/barang?favorit=1 — barang favorit di layar Jual (D-02).
 * GET /api/barang?harga=beli_kosong|jual_kosong — barang yang harganya belum
 * diisi (D-05, D-06), hanya untuk peran yang boleh mengubah harga.
 * Semua peran yang sudah masuk boleh mencari (kasir butuh saat melayani).
 * Harga beli disembunyikan dari kasir (Tabel 4.10: kasir tidak melihat laba-rugi).
 */
export async function GET(req: NextRequest) {
  // Selalu dirender saat permintaan (bukan saat build): bergantung sesi & DB.
  await connection();
  try {
    const sesi = await butuhSesi();
    const db = butuhDb();

    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const limitDiminta = Number(req.nextUrl.searchParams.get("limit") ?? 50);
    const berbarcode = req.nextUrl.searchParams.get("berbarcode") === "1";
    const limit = berbarcode
      ? BATAS_INDEKS
      : Number.isFinite(limitDiminta)
        ? Math.min(Math.max(limitDiminta, 1), BATAS_DAFTAR)
        : 50;

    // PENTING: Barcode dicari dengan exact match dulu, baru fallback ke ILIKE untuk nama
    // Ini mempertahankan nol di depan (0899...) dan mendukung pencarian partial nama
    const pola = `%${q}%`;
    const syarat: (SQL | undefined)[] = [eq(barang.aktif, true)];
    if (req.nextUrl.searchParams.get("favorit") === "1") syarat.push(eq(barang.favorit, true));
    const harga = req.nextUrl.searchParams.get("harga");
    if (harga) {
      await requireIzin(SUMBER_DAYA.HARGA_BARANG, "lihat");
      if (harga !== "beli_kosong" && harga !== "jual_kosong") {
        throw new GalatHttp(400, "saringan_tidak_dikenal", "Saringan harga tidak dikenal.");
      }
      const kolom = harga === "beli_kosong" ? barang.hargaBeliTerakhir : barang.hargaJualAktif;
      syarat.push(eq(barang.tipe, "barang"), eq(kolom, 0));
    }
    if (berbarcode) syarat.push(isNotNull(barang.kodeBarcode));
    if (q) {
      // Prioritas: exact match barcode, kemudian partial match nama atau barcode
      syarat.push(
        or(
          eq(barang.kodeBarcode, q), // Exact match untuk barcode (termasuk nol di depan)
          ilike(barang.namaBarang, pola), // Partial match untuk nama
          ilike(barang.kodeBarcode, pola) // Partial match untuk barcode
        )
      );
    }
    const kondisi = and(...syarat);

    const daftar = await db
      .select({
        idBarang: barang.idBarang,
        kodeBarcode: barang.kodeBarcode,
        namaBarang: barang.namaBarang,
        idLini: barang.idLini,
        namaLini: liniUsaha.namaLini,
        tipe: barang.tipe,
        satuan: barang.satuan,
        hargaJualAktif: barang.hargaJualAktif,
        hargaBeliTerakhir: barang.hargaBeliTerakhir,
        stokMinimum: barang.stokMinimum,
        cepatRusak: barang.cepatRusak,
        favorit: barang.favorit,
        stokTotal: sql<number>`coalesce((select sum(sb.jumlah_sisa) from stok_batch sb where sb.id_barang = ${barang.idBarang}), 0)::float`,
      })
      .from(barang)
      .innerJoin(liniUsaha, eq(barang.idLini, liniUsaha.idLini))
      .where(kondisi)
      .orderBy(asc(barang.namaBarang))
      .limit(limit);

    const bolehLihatHargaBeli = sesi.peran !== PERAN.KASIR;

    return Response.json({
      // Daftar bisa terpotong `limit`; jumlah sebenarnya dikirim agar tidak menyesatkan.
      total: daftar.length < limit ? daftar.length : await db.$count(barang, kondisi),
      barang: daftar.map((b) => ({
        ...b,
        stokMinimum: Number(b.stokMinimum),
        hargaBeliTerakhir: bolehLihatHargaBeli ? b.hargaBeliTerakhir : null,
      })),
    });
  } catch (galat) {
    return responsGalat(galat);
  }
}

/**
 * POST /api/barang — tambah barang baru (hanya Pemilik; pemilik toko yang
 * mengatur data barang & barcode).
 *
 * Stok dihitung dari `stok_batch`, jadi stok awal dicatat sebagai satu batch
 * tanpa penerimaan. Barang, harga awal (BR-01), batch, dan log disimpan dalam
 * satu transaksi: semua berhasil atau semua batal.
 */
export async function POST(req: NextRequest) {
  await connection();
  try {
    const sesi = await requireIzin(SUMBER_DAYA.MASTER_BARANG, "ubah");
    const db = butuhDb();
    const data = skemaBarangBaru.parse(await bacaJson(req));
    await tolakBarcodeGanda(db, data.kodeBarcode ?? null);
    await tolakLiniUmum(db, data.idLini);

    const barangBaru = await db.transaction(async (tx) => {
      const [baru] = await tx
        .insert(barang)
        .values({
          kodeBarcode: data.kodeBarcode ?? null,
          namaBarang: data.namaBarang,
          idLini: data.idLini,
          tipe: data.tipe,
          satuan: data.satuan,
          hargaJualAktif: data.hargaJualAktif,
          hargaBeliTerakhir: data.hargaBeliTerakhir,
          stokMinimum: String(data.stokMinimum),
          cepatRusak: data.cepatRusak,
          favorit: data.favorit ?? false,
        })
        .returning({
          idBarang: barang.idBarang,
          kodeBarcode: barang.kodeBarcode,
          namaBarang: barang.namaBarang,
        });

      await tx.insert(riwayatHarga).values({
        idBarang: baru.idBarang,
        hargaJual: data.hargaJualAktif,
        hargaBeli: data.hargaBeliTerakhir,
        diubahOleh: sesi.idPengguna,
      });

      if (data.stokAwal > 0) {
        await tx.insert(stokBatch).values({
          idBarang: baru.idBarang,
          jumlahSisa: String(data.stokAwal),
          tglKedaluwarsa: data.tglKedaluwarsa ?? null,
          statusMilik: "sendiri",
        });
      }

      await catatAktivitas(tx, {
        idPengguna: sesi.idPengguna,
        aksi: "tambah_barang",
        objek: `barang#${baru.idBarang}`,
        detail: `${baru.namaBarang}; stok awal ${data.stokAwal} ${data.satuan}; harga beli ${data.hargaBeliTerakhir}`,
      });

      return baru;
    });

    return Response.json(
      { barang: { ...barangBaru, stokTotal: data.stokAwal } },
      { status: 201 },
    );
  } catch (galat) {
    return responsGalat(galat);
  }
}
