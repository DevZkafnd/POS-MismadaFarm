import { GalatHttp } from "@/lib/http";
import { akses, type SumberDaya, type TingkatAkses } from "./izin";
import { getSesi, type Sesi } from "./session";

/**
 * Penegakan hak akses di sisi server (lapisan kedua setelah UI menyembunyikan
 * menu/tombol). Setiap Route Handler wajib memanggil `requireIzin` dengan
 * sumber daya + tingkat yang dibutuhkan. Peta izin terpusat ada di `izin.ts`.
 */

export async function butuhSesi(): Promise<Sesi> {
  const sesi = await getSesi();
  if (!sesi) {
    throw new GalatHttp(401, "belum_masuk", "Anda belum masuk. Silakan login dulu.");
  }
  return sesi;
}

/**
 * Wajib punya tingkat akses tertentu atas sumber daya.
 * - tingkat "lihat": izinkan bila peran berhak "lihat" ATAU "ubah".
 * - tingkat "ubah": izinkan hanya bila peran berhak "ubah".
 */
export async function requireIzin(
  sumber: SumberDaya,
  tingkat: TingkatAkses = "lihat",
): Promise<Sesi> {
  const sesi = await butuhSesi();
  const dimiliki = akses(sesi.peran, sumber);
  const boleh = tingkat === "lihat" ? dimiliki !== null : dimiliki === "ubah";
  if (!boleh) {
    throw new GalatHttp(403, "akses_ditolak", "Anda tidak punya hak akses untuk tindakan ini.");
  }
  return sesi;
}
