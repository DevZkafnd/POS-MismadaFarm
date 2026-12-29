import { and, eq, ne } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { barang } from "@/lib/db/schema";
import { GalatHttp } from "@/lib/http";

/** Tolak barcode yang sudah dipakai barang lain, dengan menyebut nama barangnya. */
export async function tolakBarcodeGanda(
  db: Db,
  kode: string | null,
  kecualiId?: number,
): Promise<void> {
  if (!kode) return;
  const [ada] = await db
    .select({ nama: barang.namaBarang })
    .from(barang)
    .where(
      and(
        eq(barang.kodeBarcode, kode),
        kecualiId === undefined ? undefined : ne(barang.idBarang, kecualiId),
      ),
    )
    .limit(1);
  if (ada) {
    throw new GalatHttp(409, "barcode_terpakai", `Barcode ${kode} sudah dipakai: ${ada.nama}.`);
  }
}
