import { type NextRequest, connection } from "next/server";
import { asc } from "drizzle-orm";
import { butuhSesi } from "@/lib/auth/rbac";
import { liniUsaha } from "@/lib/db/schema";
import { adalahLiniUmum } from "@/lib/domain/lini";
import { butuhDb, responsGalat } from "@/lib/http";

/**
 * GET /api/lini — daftar lini usaha (F07).
 * Lini "Umum" hanya disertakan untuk form pengeluaran (?untuk=pengeluaran).
 */
export async function GET(req: NextRequest) {
  await connection();
  try {
    await butuhSesi();
    const db = butuhDb();

    const daftar = await db
      .select({ idLini: liniUsaha.idLini, namaLini: liniUsaha.namaLini })
      .from(liniUsaha)
      .orderBy(asc(liniUsaha.namaLini));

    const denganUmum = req.nextUrl.searchParams.get("untuk") === "pengeluaran";
    return Response.json({
      lini: denganUmum ? daftar : daftar.filter((l) => !adalahLiniUmum(l.namaLini)),
    });
  } catch (galat) {
    return responsGalat(galat);
  }
}
