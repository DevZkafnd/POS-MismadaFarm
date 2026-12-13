"use client";

import { useEffect, useState } from "react";
import { bolehLihat, bolehUbah, type SumberDaya, type TingkatAkses } from "./izin";
import type { NamaPeran } from "./peran";

/**
 * Hook klien untuk mengambil peran pengguna yang sedang masuk, plus pengecekan
 * izin memakai PETA IZIN terpusat. Dipakai halaman untuk menyembunyikan tombol
 * aksi bila peran hanya berhak "lihat".
 */

export type PenggunaAktif = {
  idPengguna: number;
  nama: string;
  username: string;
  peran: NamaPeran;
};

export function usePenggunaAktif(): { pengguna: PenggunaAktif | null; memuat: boolean } {
  const [pengguna, setPengguna] = useState<PenggunaAktif | null>(null);
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    let batal = false;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { pengguna: null }))
      .then((d: { pengguna: PenggunaAktif | null }) => {
        if (!batal) setPengguna(d.pengguna);
      })
      .catch(() => {
        if (!batal) setPengguna(null);
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  return { pengguna, memuat };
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
