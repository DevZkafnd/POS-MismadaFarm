"use client";

import { useCallback, useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { formatJumlah } from "@/lib/angka";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { useCariBarang } from "@/lib/klienApi";
import { JENIS_RETUR, LABEL_JENIS_RETUR, nilaiRetur, type JenisRetur } from "@/lib/domain/retur";

/**
 * Retur (F15 / FR-09, BR-06).
 * Retur pelanggan dinilai dari harga satuan transaksi asal; retur ke pemasok
 * dinilai dari harga beli penerimaan atau riwayat harga.
 */

type Barang = {
  idBarang: number;
  namaBarang: string;
  satuan: string;
  tipe: string;
  hargaBeliTerakhir: number | null;
};

type Sumber = {
  idDetailPenjualan?: number;
  idPenerimaan?: number;
  label: string;
  hargaSatuan?: number;
  hargaBeli?: number;
  jumlah: number;
  /** Yang masih boleh diretur dari asal ini. */
  sisa: number;
};

type DaftarRetur = {
  idRetur: number;
  jenis: JenisRetur;
  namaBarang: string;
  satuan: string;
  jumlah: number;
  nilai: number;
  alasan: string;
  tanggal: string;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default function HalamanRetur() {
  const [versi, setVersi] = useState(0);
  // Di sini, bukan di form: form dipasang ulang setelah menyimpan.
  const [pesan, setPesan] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Ikon nama="retur" className="h-6 w-6 text-emerald-700" />
        <h1 className="text-xl font-bold">Retur</h1>
      </div>
      {pesan && (
        <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {pesan}
        </p>
      )}
      <FormRetur
        key={`form-${versi}`}
        onSukses={(teks) => {
          setPesan(teks);
          setVersi((v) => v + 1);
        }}
      />
      <DaftarRetur key={`daftar-${versi}`} />
    </div>
  );
}

function FormRetur({ onSukses }: { onSukses: (pesan: string) => void }) {
  const [jenis, setJenis] = useState<JenisRetur>("pelanggan");
  const [barang, setBarang] = useState<Barang | null>(null);
  const [sumber, setSumber] = useState<Sumber[]>([]);
  const [idSumber, setIdSumber] = useState<string>("");
  const [jumlah, setJumlah] = useState("1");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const { pengguna } = usePenggunaAktif();
  const bolehBuat = izinkan(pengguna?.peran, SUMBER_DAYA.RETUR_PELANGGAN, "ubah");
  const bolehReturPemasok = izinkan(pengguna?.peran, SUMBER_DAYA.RETUR_PEMASOK, "ubah");

  const muatSumber = useCallback(
    async (b: Barang, j: JenisRetur) => {
      setSumber([]);
      setIdSumber("");
      try {
        const res = await fetch(`/api/retur/sumber?jenis=${j}&idBarang=${b.idBarang}`);
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { sumber: Sumber[] };
        setSumber(data.sumber);
        const awal = data.sumber.find((s) => s.sisa > 0) ?? data.sumber[0];
        if (awal) setIdSumber(String(j === "pemasok" ? awal.idPenerimaan : awal.idDetailPenjualan));
      } catch {
        setGalat("Gagal memuat data asal retur.");
      }
    },
    [],
  );

  function pilihBarang(b: Barang) {
    setBarang(b);
    setGalat(null);
    void muatSumber(b, jenis);
  }

  function gantiJenis(j: JenisRetur) {
    setJenis(j);
    if (barang) void muatSumber(barang, j);
  }

  const sumberTerpilih = sumber.find((s) =>
    jenis === "pelanggan"
      ? String(s.idDetailPenjualan) === idSumber
      : String(s.idPenerimaan ?? "") === idSumber,
  );

  const hargaSatuan =
    jenis === "pelanggan"
      ? (sumberTerpilih?.hargaSatuan ?? 0)
      : (sumberTerpilih?.hargaBeli ?? barang?.hargaBeliTerakhir ?? 0);

  const nilai = barang ? nilaiRetur(Number(jumlah || 0), hargaSatuan) : 0;

  async function simpan() {
    if (!barang) return setGalat("Pilih barang dulu.");
    if (jenis === "pelanggan" && !sumberTerpilih) return setGalat("Pilih item penjualan asal.");
    if (!(Number(jumlah) > 0)) return setGalat("Jumlah harus lebih dari 0.");
    if (sumberTerpilih && Number(jumlah) > sumberTerpilih.sisa) {
      return setGalat(
        sumberTerpilih.sisa > 0
          ? `Paling banyak ${formatJumlah(sumberTerpilih.sisa)} ${barang.satuan} yang bisa diretur.`
          : "Semua barang dari asal ini sudah diretur.",
      );
    }
    if (!alasan.trim()) return setGalat("Alasan retur wajib diisi.");
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch("/api/retur", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenis,
          idBarang: barang.idBarang,
          jumlah: Number(jumlah),
          alasan: alasan.trim(),
          idDetailPenjualan: jenis === "pelanggan" ? sumberTerpilih?.idDetailPenjualan : null,
          idPenerimaan: jenis === "pemasok" ? (sumberTerpilih?.idPenerimaan ?? null) : null,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal menyimpan retur.");
        return;
      }
      const data = (await res.json()) as { nilai: number };
      onSukses(`Retur tersimpan. Nilai ${rupiah.format(data.nilai)}.`);
    } catch {
      setGalat("Tidak bisa menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  if (!bolehBuat) return null;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {JENIS_RETUR.filter((j) => j !== "pemasok" || bolehReturPemasok).map((j) => (
          <button
            key={j}
            type="button"
            onClick={() => gantiJenis(j)}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors ${
              jenis === j
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            <Ikon nama="retur" className="h-4 w-4" />
            {LABEL_JENIS_RETUR[j]}
          </button>
        ))}
      </div>

      <CariBarang onPilih={pilihBarang} />

      {barang && (
        <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <Ikon nama="barang" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-zinc-900">{barang.namaBarang}</p>
              <p className="text-xs text-zinc-500">satuan {barang.satuan}</p>
            </div>
          </div>

          <label className="text-sm font-medium text-zinc-700">
            {jenis === "pelanggan" ? "Item penjualan asal" : "Penerimaan asal"}
          </label>
          <select
            value={idSumber}
            onChange={(e) => setIdSumber(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
          >
            {jenis === "pemasok" && <option value="">Tanpa rujukan (pakai harga beli terakhir)</option>}
            {jenis === "pelanggan" && sumber.length === 0 && (
              <option value="">Tidak ada penjualan untuk barang ini</option>
            )}
            {sumber.map((s) => (
              <option
                key={s.idDetailPenjualan ?? s.idPenerimaan}
                value={s.idDetailPenjualan ?? s.idPenerimaan}
              >
                {s.label} · {rupiah.format(s.hargaSatuan ?? s.hargaBeli ?? 0)} · sisa{" "}
                {formatJumlah(s.sisa)}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="jumlah-retur" className="text-sm font-medium text-zinc-700">
                Jumlah
              </label>
              <input
                id="jumlah-retur"
                type="number"
                min={0}
                step="0.001"
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-zinc-700">Harga satuan</label>
              <p className="flex min-h-11 items-center rounded-lg bg-zinc-100 px-3 font-semibold text-zinc-900">
                {rupiah.format(hargaSatuan)}
              </p>
            </div>
          </div>

          {sumberTerpilih && (
            <p className="text-sm text-zinc-600">
              Bisa diretur paling banyak {formatJumlah(sumberTerpilih.sisa)} {barang.satuan}
              {sumberTerpilih.sisa < sumberTerpilih.jumlah && " (sebagian sudah diretur)"}.
            </p>
          )}

          <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2.5">
            <span className="text-sm text-zinc-600">Nilai retur</span>
            <span className="font-bold text-emerald-800">{rupiah.format(nilai)}</span>
          </div>

          <label className="text-sm font-medium text-zinc-700">Alasan retur (wajib)</label>
          <textarea
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            rows={2}
            placeholder="mis. barang rusak, salah kirim"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900"
          />
        </section>
      )}

      {galat && (
        <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          {galat}
        </p>
      )}
      <button
        type="button"
        onClick={() => void simpan()}
        disabled={memuat || !barang}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
      >
        <Ikon nama="centang" className="h-5 w-5" />
        {memuat ? "Menyimpan…" : "Simpan Retur"}
      </button>
    </>
  );
}

function CariBarang({ onPilih }: { onPilih: (b: Barang) => void }) {
  const [q, setQ] = useState("");
  const { hasil, galat } = useCariBarang<Barang>(q);

  return (
    <section className="flex flex-col gap-2">
      <div className="relative">
        <Ikon
          nama="cari"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari barang untuk diretur…"
          className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white pl-9 pr-3 text-zinc-900"
        />
      </div>
      {galat && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {galat}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {hasil
          .filter((b) => b.tipe !== "jasa")
          .slice(0, 6)
          .map((b) => (
            <button
              key={b.idBarang}
              type="button"
              onClick={() => onPilih(b)}
              className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 text-left text-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50"
            >
              <span className="font-medium text-zinc-900">{b.namaBarang}</span>
              <span className="shrink-0 text-xs text-zinc-500">satuan {b.satuan}</span>
            </button>
          ))}
      </div>
    </section>
  );
}

function DaftarRetur() {
  const [daftar, setDaftar] = useState<DaftarRetur[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    fetch("/api/retur")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return (await res.json()) as { retur: DaftarRetur[] };
      })
      .then((data) => {
        if (!batal) setDaftar(data.retur);
      })
      .catch(() => {
        if (!batal) setGalat("Gagal memuat daftar retur.");
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, []);

  if (memuat) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (galat)
    return (
      <p className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
        <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
        {galat}
      </p>
    );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Ikon nama="retur" className="h-5 w-5 text-emerald-700" />
        <h2 className="text-lg font-bold">Riwayat Retur</h2>
      </div>
      {daftar.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-500 shadow-sm">
          Belum ada retur.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {daftar.map((r) => (
            <li
              key={r.idRetur}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
            >
              <div className="min-w-0">
                <p className="font-semibold text-zinc-900">
                  {r.namaBarang}{" "}
                  <span className="text-xs text-zinc-500">
                    {LABEL_JENIS_RETUR[r.jenis]}
                  </span>
                </p>
                <p className="text-xs text-zinc-500">
                  {formatJumlah(r.jumlah)} {r.satuan} · {r.tanggal} · {r.alasan}
                </p>
              </div>
              <span className="shrink-0 font-semibold text-emerald-800">{rupiah.format(r.nilai)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
