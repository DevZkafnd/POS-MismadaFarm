"use client";

import { useEffect, useState } from "react";

/** Galat API dengan pesan yang siap ditampilkan ke pengguna. */
export class GalatApi extends Error {}

/**
 * Ambil JSON dari API. Balasan galat SELALU menjadi `GalatApi`, tidak pernah
 * diteruskan sebagai data kosong: halaman yang membaca `data.barang` dari
 * balasan galat dulu runtuh seluruhnya (T-1).
 */
export async function ambilJson<T>(url: string, init?: RequestInit): Promise<T> {
  return (await ambilDenganAsal<T>(url, init)).data;
}

/** Seperti `ambilJson`, sekaligus memberi tahu bila datanya salinan di HP. */
export async function ambilDenganAsal<T>(
  url: string,
  init?: RequestInit,
): Promise<{ data: T; dariSalinan: boolean }> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch {
    throw new GalatApi("Tidak bisa menghubungi server. Periksa sinyal, lalu coba lagi.");
  }
  const isi = (await res.json().catch(() => null)) as (T & { pesan?: string }) | null;
  if (!res.ok || isi === null) {
    throw new GalatApi(isi?.pesan ?? `Server sedang bermasalah (kode ${res.status}). Coba lagi.`);
  }
  return { data: isi, dariSalinan: res.headers.get("X-Dari-Salinan") === "1" };
}

export function kirimJson<T>(url: string, isi: unknown, method = "POST"): Promise<T> {
  return ambilJson<T>(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(isi),
  });
}

export function pesanGalat(galat: unknown): string {
  return galat instanceof GalatApi ? galat.message : "Terjadi kesalahan. Coba lagi.";
}

/** Pencarian barang dengan jeda ketik, dipakai layar penerimaan, opname, retur. */
export function useCariBarang<T>(q: string): { hasil: T[]; galat: string | null } {
  const [keadaan, setKeadaan] = useState<{ hasil: T[]; galat: string | null }>({
    hasil: [],
    galat: null,
  });

  useEffect(() => {
    let batal = false;
    const timer = setTimeout(async () => {
      try {
        const data = await ambilJson<{ barang: T[] }>(
          `/api/barang?q=${encodeURIComponent(q.trim())}&limit=20`,
        );
        if (!batal) setKeadaan({ hasil: data.barang, galat: null });
      } catch (e) {
        if (!batal) setKeadaan({ hasil: [], galat: pesanGalat(e) });
      }
    }, 300);
    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, [q]);

  return keadaan;
}
