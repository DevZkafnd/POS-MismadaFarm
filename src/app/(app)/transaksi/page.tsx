"use client";

import { useCallback, useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";

/**
 * Riwayat Transaksi (F03 / FR-03, BR-13 / FR-17).
 *
 * Menampilkan daftar penjualan. Transaksi tidak pernah dihapus; bila perlu,
 * Penerus Usaha dapat membatalkannya dengan alasan (status menjadi "dibatalkan").
 */

type Transaksi = {
  idTransaksi: string;
  noTransaksi: string;
  waktu: string;
  metode: "tunai" | "kasbon";
  total: number;
  statusTransaksi: "aktif" | "dibatalkan";
  alasanBatal: string | null;
  namaKasir: string;
  namaPelanggan: string | null;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatWaktu(nilai: string): string {
  const d = new Date(nilai);
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export default function HalamanTransaksi() {
  const { pengguna } = usePenggunaAktif();
  const [daftar, setDaftar] = useState<Transaksi[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [pilih, setPilih] = useState<Transaksi | null>(null);
  const [versi, setVersi] = useState(0);

  const bolehBatal = izinkan(pengguna?.peran, SUMBER_DAYA.PEMBATALAN, "ubah");

  useEffect(() => {
    let batal = false;
    setMemuat(true);
    fetch("/api/transaksi")
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { pesan?: string };
          throw new Error(data.pesan ?? "Gagal memuat transaksi.");
        }
        return (await res.json()) as { transaksi: Transaksi[] };
      })
      .then((data) => {
        if (!batal) setDaftar(data.transaksi);
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat transaksi.");
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, [versi]);

  const muatUlang = useCallback(() => setVersi((v) => v + 1), []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <Ikon nama="jual" className="h-6 w-6" />
          Riwayat Transaksi
        </h1>
        <p className="text-sm text-zinc-500">
          Transaksi tidak bisa dihapus. Bila ada kekeliruan, Penerus Usaha dapat membatalkan dengan
          alasan.
        </p>
      </div>

      {galat && (
        <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          {galat}
        </p>
      )}

      <p className="text-sm text-zinc-500">
        {memuat ? "Memuat…" : `${daftar.length} transaksi terbaru`}
      </p>

      <ul className="flex flex-col gap-2">
        {daftar.map((t) => (
          <li
            key={t.idTransaksi}
            className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-zinc-900">{t.noTransaksi}</p>
                <p className="text-xs text-zinc-500">
                  {formatWaktu(t.waktu)} · {t.namaKasir}
                  {t.namaPelanggan ? ` · ${t.namaPelanggan}` : ""}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                  t.statusTransaksi === "dibatalkan"
                    ? "bg-red-50 text-red-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {t.statusTransaksi === "dibatalkan" ? "Dibatalkan" : "Aktif"}
              </span>
            </div>

            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs text-zinc-500">Total · {t.metode}</p>
                <p className="text-lg font-bold">{rupiah.format(t.total)}</p>
              </div>
              {bolehBatal && t.statusTransaksi === "aktif" && (
                <button
                  type="button"
                  onClick={() => setPilih(t)}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                >
                  <Ikon nama="hapus" className="h-4 w-4" />
                  Batalkan
                </button>
              )}
            </div>

            {t.statusTransaksi === "dibatalkan" && t.alasanBatal && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                Alasan: {t.alasanBatal}
              </p>
            )}
          </li>
        ))}
        {daftar.length === 0 && !memuat && !galat && (
          <li className="rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
            Belum ada transaksi.
          </li>
        )}
      </ul>

      {pilih && (
        <DialogBatal
          transaksi={pilih}
          onTutup={() => setPilih(null)}
          onSukses={() => {
            setPilih(null);
            muatUlang();
          }}
        />
      )}
    </div>
  );
}

function DialogBatal({
  transaksi,
  onTutup,
  onSukses,
}: {
  transaksi: Transaksi;
  onTutup: () => void;
  onSukses: () => void;
}) {
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function batalkan() {
    if (!alasan.trim()) {
      setGalat("Alasan pembatalan wajib diisi.");
      return;
    }
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch(`/api/transaksi/${transaksi.idTransaksi}/batal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alasan: alasan.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal membatalkan transaksi.");
        return;
      }
      onSukses();
    } catch {
      setGalat("Tidak bisa menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Ikon nama="peringatan" className="h-5 w-5 text-red-600" />
          Batalkan Transaksi
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {transaksi.noTransaksi} · {rupiah.format(transaksi.total)}
        </p>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Transaksi tidak dihapus, hanya berstatus “dibatalkan”. Stok dan saldo kasbon dikembalikan,
          lalu transaksi keluar dari laporan. Tindakan ini tercatat di riwayat aktivitas.
        </p>

        <label className="mt-4 block text-sm font-medium text-zinc-700">Alasan pembatalan *</label>
        <textarea
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          rows={3}
          placeholder="mis. salah input barang, pelanggan batal beli"
          className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
        />

        {galat && (
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-red-700">
            <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
            {galat}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onTutup}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100"
          >
            <Ikon nama="tutup" className="h-4 w-4" />
            Batal
          </button>
          <button
            type="button"
            onClick={() => void batalkan()}
            disabled={memuat || !alasan.trim()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
          >
            <Ikon nama="hapus" className="h-4 w-4" />
            {memuat ? "Memproses…" : "Ya, Batalkan"}
          </button>
        </div>
      </div>
    </div>
  );
}
