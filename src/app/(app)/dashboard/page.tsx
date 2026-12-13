"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Ikon, { type NamaIkon } from "@/components/Ikon";
import { izinkan } from "@/lib/auth/klien";
import { SUMBER_DAYA, type TingkatAkses } from "@/lib/auth/izin";
import { LABEL_PERAN, PERAN, type NamaPeran } from "@/lib/auth/peran";
import { menuPerTahap } from "@/lib/navigasi";

type Pengguna = { nama: string; username: string; peran: NamaPeran };

/**
 * Layar utama. Dua bagian:
 * 1) "Aksi cepat" — tombol besar untuk tugas tersering, DIBEDAKAN per peran agar
 *    Kasir jelas berbeda dari Pemilik: Kasir = alur jual, Pemilik = pengelolaan.
 * 2) Menu lengkap yang dikelompokkan mengikuti lima tahap journey; memakai sumber menu yang sama
 *    dengan sidebar sehingga tidak ada layar yang "hilang" (temuan Y3).
 */

type AksiCepat = {
  href: string;
  judul: string;
  ikon: NamaIkon;
  sumber: (typeof SUMBER_DAYA)[keyof typeof SUMBER_DAYA];
  butuh?: TingkatAkses;
};

const AKSI_CEPAT: Record<NamaPeran, AksiCepat[]> = {
  // Kasir: alur harian di depan meja — jual, cek stok, kasbon, tutup toko.
  [PERAN.KASIR]: [
    { href: "/jual", judul: "Jual Barang", ikon: "jual", sumber: SUMBER_DAYA.PENJUALAN, butuh: "ubah" },
    { href: "/barang", judul: "Cek Stok", ikon: "barang", sumber: SUMBER_DAYA.CEK_STOK },
    { href: "/kasbon", judul: "Kasbon", ikon: "kasbon", sumber: SUMBER_DAYA.KASBON, butuh: "ubah" },
    { href: "/rekap", judul: "Tutup Toko", ikon: "rekap", sumber: SUMBER_DAYA.REKAP_HARIAN, butuh: "ubah" },
  ],
  // Pemilik: pengadaan, penataan stok, dan laporan (Pemilik tidak menjual).
  [PERAN.PEMILIK]: [
    { href: "/penerimaan", judul: "Penerimaan Barang", ikon: "penerimaan", sumber: SUMBER_DAYA.PENERIMAAN, butuh: "ubah" },
    { href: "/barang", judul: "Cek Stok & Barang", ikon: "barang", sumber: SUMBER_DAYA.CEK_STOK },
    { href: "/opname", judul: "Hitung Stok", ikon: "opname", sumber: SUMBER_DAYA.OPNAME, butuh: "ubah" },
    { href: "/laporan", judul: "Laporan", ikon: "laporan", sumber: SUMBER_DAYA.LAPORAN, butuh: "ubah" },
  ],
};

export default function HalamanDasbor() {
  const [pengguna, setPengguna] = useState<Pengguna | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { pengguna: Pengguna };
        setPengguna(data.pengguna);
      })
      .catch(() => undefined);
  }, []);

  if (!pengguna) {
    return <p className="text-zinc-500">Memuat…</p>;
  }

  const grupMenu = menuPerTahap(pengguna.peran);
  // Tombol aksi cepat disembunyikan bila peran hanya berhak "lihat" (Tabel 4.10).
  const aksiCepat = AKSI_CEPAT[pengguna.peran].filter((a) =>
    izinkan(pengguna.peran, a.sumber, a.butuh ?? "lihat"),
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl bg-emerald-900 px-5 py-6 text-white shadow-sm">
        <p className="text-sm text-emerald-100">Selamat datang,</p>
        <h1 className="mt-0.5 text-2xl font-bold text-white">{pengguna.nama}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-50 ring-1 ring-white/20 ring-inset">
          <Ikon nama="akun" className="h-3.5 w-3.5" />
          {LABEL_PERAN[pengguna.peran]}
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Aksi cepat</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {aksiCepat.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="group flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white p-4 text-center shadow-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-100 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                <Ikon nama={a.ikon} className="h-7 w-7" />
              </span>
              <span className="text-base font-semibold text-emerald-900">{a.judul}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-lg font-bold">Semua menu (sesuai tahap)</h2>
        {grupMenu.map(({ tahap, item }) => (
          <div key={tahap.nomor} className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-zinc-500">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                {tahap.nomor}
              </span>
              {tahap.nama}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {item.map((m) => (
                <Link
                  key={m.href}
                  href={m.href}
                  className="group flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                    <Ikon nama={m.ikon} className="h-6 w-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold text-emerald-900">{m.label}</span>
                    <span className="mt-0.5 block text-sm text-zinc-500">{m.keterangan}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
