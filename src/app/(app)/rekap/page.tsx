"use client";

import { useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";

/**
 * Rekap harian + pembanding kas (F11 / FR-13, BR-09).
 * Kas seharusnya = kas awal + penjualan tunai + pelunasan piutang
 *                  − pengeluaran tunai − pembayaran tunai ke pemasok.
 * Bila ada selisih, keterangan wajib diisi sebelum rekap dikunci.
 */

type Komponen = {
  penjualanTunai: number;
  pelunasanPiutang: number;
  pengeluaranTunai: number;
  pembayaranPemasokTunai: number;
};

type Rekap = {
  idRekap: number;
  tanggal: string;
  kasSeharusnya: number;
  kasFisik: number;
  selisih: number;
  keterangan: string | null;
  statusKunci: boolean;
  kasAwal: number;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default function HalamanRekap() {
  const [versi, setVersi] = useState(0);
  const [pesan, setPesan] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Ikon nama="rekap" className="h-6 w-6 text-emerald-700" />
          <h1 className="text-xl font-bold">Rekap Kas Harian</h1>
        </div>
        <p className="text-sm text-zinc-500">
          Tutup toko: catat kas awal, hitung uang fisik, lalu kunci bila sudah cocok.
        </p>
      </div>
      {pesan && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {pesan}
        </p>
      )}
      <FormRekap
        key={versi}
        onSukses={(teks) => {
          setPesan(teks);
          setVersi((v) => v + 1);
        }}
      />
    </div>
  );
}

function FormRekap({ onSukses }: { onSukses: (pesan: string) => void }) {
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const { pengguna } = usePenggunaAktif();
  const bolehUbah = izinkan(pengguna?.peran, SUMBER_DAYA.REKAP_HARIAN, "ubah");

  const [tanggal, setTanggal] = useState("");
  const [komponen, setKomponen] = useState<Komponen | null>(null);
  const [rekap, setRekap] = useState<Rekap | null>(null);
  const [terkunci, setTerkunci] = useState(false);

  const [kasAwal, setKasAwal] = useState("");
  const [kasFisik, setKasFisik] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [galatForm, setGalatForm] = useState<string | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiKunci, setKonfirmasiKunci] = useState(false);

  useEffect(() => {
    let batal = false;
    fetch("/api/rekap")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return (await res.json()) as { tanggal: string; komponen: Komponen; rekap: Rekap | null };
      })
      .then((data) => {
        if (batal) return;
        setTanggal(data.tanggal);
        setKomponen(data.komponen);
        setRekap(data.rekap);
        setTerkunci(Boolean(data.rekap?.statusKunci));
        if (data.rekap) {
          setKasAwal(String(data.rekap.kasAwal));
          setKasFisik(String(data.rekap.kasFisik));
          setKeterangan(data.rekap.keterangan ?? "");
        }
      })
      .catch(() => {
        if (!batal) setGalat("Gagal memuat data rekap.");
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  const kasAwalAngka = Number(kasAwal || 0);
  const kasFisikAngka = Number(kasFisik || 0);
  const kasSeharusnya = komponen
    ? kasAwalAngka +
      komponen.penjualanTunai +
      komponen.pelunasanPiutang -
      komponen.pengeluaranTunai -
      komponen.pembayaranPemasokTunai
    : 0;
  const selisih = Math.round(kasFisikAngka - kasSeharusnya);
  const perluKeterangan = selisih !== 0;

  async function kirim(kunci: boolean) {
    if (!Number.isInteger(kasAwalAngka) || kasAwalAngka < 0) {
      return setGalatForm("Kas awal harus bilangan bulat (≥ 0).");
    }
    if (!Number.isInteger(kasFisikAngka) || kasFisikAngka < 0) {
      return setGalatForm("Uang fisik harus bilangan bulat (≥ 0).");
    }
    if (kunci && perluKeterangan && keterangan.trim() === "") {
      return setGalatForm("Selisih wajib diberi keterangan sebelum dikunci.");
    }
    setMenyimpan(true);
    setKonfirmasiKunci(false);
    setGalatForm(null);
    try {
      const res = await fetch("/api/rekap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kasAwal: kasAwalAngka,
          kasFisik: kasFisikAngka,
          keterangan: keterangan.trim() || null,
          kunci,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalatForm(data.pesan ?? "Gagal menyimpan rekap.");
        return;
      }
      onSukses(kunci ? "Rekap tersimpan dan dikunci." : "Rekap tersimpan.");
    } catch {
      setGalatForm("Tidak bisa menghubungi server.");
    } finally {
      setMenyimpan(false);
    }
  }

  if (memuat) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (galat) return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>;

  const barisKomponen: { label: string; nilai: number; tanda?: "kurang" }[] = komponen
    ? [
        { label: "Penjualan tunai", nilai: komponen.penjualanTunai },
        { label: "Pelunasan kasbon", nilai: komponen.pelunasanPiutang },
        { label: "Pengeluaran tunai", nilai: komponen.pengeluaranTunai, tanda: "kurang" },
        { label: "Bayar tunai ke pemasok", nilai: komponen.pembayaranPemasokTunai, tanda: "kurang" },
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-zinc-500">
        Tanggal rekap: <span className="font-medium text-zinc-700">{tanggal}</span>
      </p>

      {terkunci && (
        <p className="flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          Rekap hari ini sudah dikunci dan tidak bisa diubah.
        </p>
      )}

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Langkah 1 — Kas awal
        </p>
        <label className="text-sm font-medium text-zinc-700">Kas awal (Rp)</label>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={kasAwal}
          onChange={(e) => setKasAwal(e.target.value)}
          disabled={terkunci}
          className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 disabled:bg-zinc-100"
        />

        <div className="flex flex-col gap-1 rounded-lg bg-zinc-50 p-3 text-sm">
          {barisKomponen.map((b) => (
            <div key={b.label} className="flex justify-between gap-2">
              <span className="text-zinc-600">
                {b.tanda === "kurang" ? "− " : "+ "}
                {b.label}
              </span>
              <span className="font-medium">{rupiah.format(b.nilai)}</span>
            </div>
          ))}
          <div className="mt-1 flex justify-between border-t border-zinc-200 pt-2">
            <span className="font-medium">Kas seharusnya</span>
            <span className="font-bold">{rupiah.format(kasSeharusnya)}</span>
          </div>
        </div>

        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Langkah 2 — Hitung uang fisik di tangan
        </p>
        <label className="text-sm font-medium text-zinc-700">Uang fisik dihitung (Rp)</label>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={kasFisik}
          onChange={(e) => setKasFisik(e.target.value)}
          disabled={terkunci}
          className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 disabled:bg-zinc-100"
        />

        <div
          className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold ${
            selisih === 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
          }`}
        >
          <span>Selisih</span>
          <span>{rupiah.format(selisih)}</span>
        </div>

        {perluKeterangan && !terkunci && (
          <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
            <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
            Ada selisih. Tulis penyebabnya di bawah sebelum mengunci.
          </p>
        )}

        <label htmlFor="keterangan-selisih" className="text-sm font-medium text-zinc-700">
          Keterangan selisih (wajib bila ada selisih)
        </label>
        <textarea
          id="keterangan-selisih"
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          disabled={terkunci}
          rows={2}
          placeholder="mis. uang kembalian belum dicatat"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 disabled:bg-zinc-100"
        />

        {galatForm && <p className="text-sm text-red-700">{galatForm}</p>}

        {!terkunci && bolehUbah && (
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Langkah 3 — Simpan atau kunci
          </p>
        )}

        {!terkunci && bolehUbah && !konfirmasiKunci && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void kirim(false)}
              disabled={menyimpan}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50"
            >
              <Ikon nama="centang" className="h-4 w-4" />
              Simpan dulu
            </button>
            <button
              type="button"
              onClick={() => {
                if (perluKeterangan && keterangan.trim() === "") {
                  return setGalatForm("Ada selisih. Isi keterangannya dulu sebelum dikunci.");
                }
                setGalatForm(null);
                setKonfirmasiKunci(true);
              }}
              disabled={menyimpan}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <Ikon nama="centang" className="h-4 w-4" />
              Simpan &amp; Kunci
            </button>
          </div>
        )}

        {!terkunci && bolehUbah && konfirmasiKunci && (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p className="flex items-center gap-2 text-sm font-medium text-amber-900">
              <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
              Kunci rekap hari ini? Setelah dikunci, rekap tidak bisa diubah lagi.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setKonfirmasiKunci(false)}
                disabled={menyimpan}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50"
              >
                <Ikon nama="tutup" className="h-4 w-4" />
                Batal
              </button>
              <button
                type="button"
                onClick={() => void kirim(true)}
                disabled={menyimpan}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                <Ikon nama="centang" className="h-4 w-4" />
                {menyimpan ? "Mengunci…" : "Ya, kunci sekarang"}
              </button>
            </div>
          </div>
        )}

        {terkunci && rekap && (
          <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">
            <p>
              Kas seharusnya {rupiah.format(rekap.kasSeharusnya)} · fisik{" "}
              {rupiah.format(rekap.kasFisik)} · selisih {rupiah.format(rekap.selisih)}
            </p>
            {rekap.keterangan && <p className="mt-1">Keterangan: {rekap.keterangan}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
