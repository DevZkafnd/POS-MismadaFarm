import { eq } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { liniUsaha } from "@/lib/db/schema";
import { adalahLiniUmum } from "@/lib/domain/lini";
import { GalatHttp } from "@/lib/http";

/** Barang dan penjualan harus punya lini sungguhan, bukan "Umum" (BR-10). */
export async function tolakLiniUmum(db: Pick<Db, "select">, idLini: number): Promise<void> {
  const [lini] = await db
    .select({ namaLini: liniUsaha.namaLini })
    .from(liniUsaha)
    .where(eq(liniUsaha.idLini, idLini));
  if (lini && adalahLiniUmum(lini.namaLini)) {
    throw new GalatHttp(400, "lini_umum", "Lini Umum hanya untuk pengeluaran. Pilih lini lain.");
  }
}
