"use client";

import { createContext, useContext } from "react";
import { bolehLihat, bolehUbah, type SumberDaya, type TingkatAkses } from "./izin";
import type { NamaPeran } from "./peran";

/**
 * Pengguna yang sedang masuk + pengecekan izin memakai PETA IZIN terpusat.
 *
 * Layout aplikasi mengambil `/api/auth/me` satu kali dan membagikannya lewat
 * konteks. Halaman tidak mengambil ulang: dulu, bila pengambilan kedua lambat
 * atau gagal, tombol aksi (mis. "Catat Bayar") tidak pernah muncul (T-6).
 */

export type PenggunaAktif = {
  idPengguna: number;
  nama: string;
  username: string;
  peran: NamaPeran;
};

export const KonteksPengguna = createContext<PenggunaAktif | null>(null);

export function usePenggunaAktif(): { pengguna: PenggunaAktif | null } {
  return { pengguna: useContext(KonteksPengguna) };
}

/** Cek izin peran (null = belum masuk / tidak berhak). */
export function izinkan(
  peran: NamaPeran | null | undefined,
  sumber: SumberDaya,
  tingkat: TingkatAkses = "lihat",
): boolean {
  if (!peran) return false;
  return tingkat === "ubah" ? bolehUbah(peran, sumber) : bolehLihat(peran, sumber);
}
