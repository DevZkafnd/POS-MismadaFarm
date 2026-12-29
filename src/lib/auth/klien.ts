"use client";

import { createContext, useContext } from "react";
import { bolehLihat, bolehUbah, type SumberDaya, type TingkatAkses } from "./izin";
import { PERAN, type NamaPeran } from "./peran";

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

const KUNCI_TERAKHIR = "mismada-pengguna-terakhir";

/**
 * Identitas terakhir di HP ini, supaya Jual tetap terbuka saat tidak ada sinyal
 * (FR-18). Hanya nama dan peran untuk tampilan: izin tetap diperiksa server
 * ketika antrean dikirim. Dihapus saat keluar atau sesi berakhir.
 */
export function simpanPenggunaTerakhir(p: PenggunaAktif | null): void {
  try {
    if (p) localStorage.setItem(KUNCI_TERAKHIR, JSON.stringify(p));
    else localStorage.removeItem(KUNCI_TERAKHIR);
  } catch {
    // Penyimpanan diblokir: aplikasi tetap jalan, hanya tidak bisa dibuka luring.
  }
}

export function bacaPenggunaTerakhir(): PenggunaAktif | null {
  try {
    const p = JSON.parse(localStorage.getItem(KUNCI_TERAKHIR) ?? "null") as PenggunaAktif | null;
    return p && Object.values(PERAN).includes(p.peran) ? p : null;
  } catch {
    return null;
  }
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
