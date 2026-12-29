"use client";

import { useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { ambilJson, kirimJson, pesanGalat } from "@/lib/klienApi";

type StatusKasbon = "belum" | "sebagian" | "lunas";

type Kasbon = {
  idPiutang: number;
  idTransaksi: string;
  namaPelanggan: string;
  noHp: string | null;
  nilaiAwal: number;
  saldo: number;
  jatuhTempo: string;
  status: StatusKasbon;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const LABEL_STATUS: Record<StatusKasbon, string> = {
  belum: "Belum bayar",
  sebagian: "Sebagian",
  lunas: "Lunas",
};

const WARNA_STATUS: Record<StatusKasbon, string> = {
  belum: "bg-red-50 text-red-700",
  sebagian: "bg-amber-50 text-amber-700",
  lunas: "bg-emerald-50 text-emerald-700",
};

export default function HalamanKasbon() {
  const [versi, setVersi] = useState(0);
  const [pilih, setPilih] = useState<Kasbon | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">Kasbon</h1>
        <p className="text-sm text-zinc-500">
          Tekan “Catat Bayar” pada baris kasbon untuk mencatat pelunasan.
        </p>
      </div>
      {pesan && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
        >
          <Ikon nama="centang" className="h-4 w-4 shrink-0" />
          {pesan}
        </p>
      )}
      <DaftarKasbon
        key={versi}
        onPilih={(k) => {
          setPesan(null);
          setPilih(k);
        }}
      />
      {pilih && (
        <DialogBayarKasbon
          kasbon={pilih}
          onTutup={() => setPilih(null)}
          onSukses={(teks) => {
            setPesan(teks);
            setPilih(null);
            setVersi((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}

function DaftarKasbon({ onPilih }: { onPilih: (k: Kasbon) => void }) {
  const [daftar, setDaftar] = useState<Kasbon[]>([]);
  const [total, setTotal] = useState(0);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const { pengguna } = usePenggunaAktif();
  const bolehCatatBayar = izinkan(pengguna?.peran, SUMBER_DAYA.KASBON, "ubah");

  useEffect(() => {
    let batal = false;
    ambilJson<{ kasbon: Kasbon[]; totalBelumLunas: number }>("/api/kasbon")
      .then((data) => {
        if (batal) return;
        setDaftar(data.kasbon);
        setTotal(data.totalBelumLunas);
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(pesanGalat(e));
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  if (memuat) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (galat) return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>;

  return (
    <>
      <section className="rounded-2xl bg-emerald-600 px-5 py-4 text-white">
        <p className="text-sm opacity-90">Total kasbon belum lunas</p>
        <p className="text-2xl font-bold">{rupiah.format(total)}</p>
      </section>

      {daftar.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-500">
          Belum ada kasbon.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {daftar.map((k) => (
            <li
              key={k.idPiutang}
              className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{k.namaPelanggan}</p>
                  <p className="text-xs text-zinc-500">
                    Jatuh tempo {k.jatuhTempo}
                    {k.noHp ? ` · ${k.noHp}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${WARNA_STATUS[k.status]}`}>
                  {LABEL_STATUS[k.status]}
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs text-zinc-500">Sisa kasbon</p>
                  <p className="text-lg font-bold">{rupiah.format(k.saldo)}</p>
                  <p className="text-xs text-zinc-500">Awal {rupiah.format(k.nilaiAwal)}</p>
                </div>
                {bolehCatatBayar && k.status !== "lunas" && (
                  <button
                    type="button"
                    onClick={() => onPilih(k)}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Ikon nama="centang" className="h-4 w-4" />
                    Catat Bayar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function DialogBayarKasbon({
  kasbon,
  onTutup,
  onSukses,
}: {
  kasbon: Kasbon;
  onTutup: () => void;
  onSukses: (pesan: string) => void;
}) {
  const [jumlah, setJumlah] = useState(String(kasbon.saldo));
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function simpan() {
    const nilai = Number(jumlah);
    if (!Number.isInteger(nilai) || nilai <= 0) {
      return setGalat("Jumlah harus bilangan bulat lebih dari 0.");
    }
    if (nilai > kasbon.saldo) return setGalat("Jumlah melebihi sisa kasbon.");
    setMemuat(true);
    setGalat(null);
    try {
      const { saldo } = await kirimJson<{ saldo: number }>("/api/kasbon", {
        idPiutang: kasbon.idPiutang,
        jumlah: nilai,
      });
      onSukses(
        `Pembayaran ${kasbon.namaPelanggan} ${rupiah.format(nilai)} tercatat. ` +
          (saldo > 0 ? `Sisa ${rupiah.format(saldo)}.` : "Kasbon lunas."),
      );
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-5 shadow-xl">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Ikon nama="kasbon" className="h-5 w-5" />
          Catat Bayar Kasbon
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {kasbon.namaPelanggan} · sisa {rupiah.format(kasbon.saldo)}
        </p>

        <label htmlFor="jumlah-bayar" className="mt-4 block text-sm font-medium text-zinc-700">
          Jumlah dibayar (Rp)
        </label>
        <input
          id="jumlah-bayar"
          type="number"
          inputMode="numeric"
          min={0}
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-lg text-zinc-900"
        />

        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => setJumlah(String(kasbon.saldo))}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100"
          >
            <Ikon nama="centang" className="h-4 w-4" />
            Lunasi
          </button>
        </div>

        {galat && <p className="mt-3 text-sm text-red-700">{galat}</p>}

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
            onClick={() => void simpan()}
            disabled={memuat || jumlah === ""}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <Ikon nama="centang" className="h-4 w-4" />
            {memuat ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}
