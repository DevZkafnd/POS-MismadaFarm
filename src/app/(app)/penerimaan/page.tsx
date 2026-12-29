"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import Ikon from "@/components/Ikon";
import { formatJumlah } from "@/lib/angka";
import { galatHargaBeli, peringatanPenerimaan } from "@/lib/domain/harga";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { ambilJson, kirimJson, pesanGalat, useCariBarang } from "@/lib/klienApi";
import { JENIS_PENERIMAAN, type JenisPenerimaan } from "@/lib/validasi/penerimaan";

type Pemasok = { idPemasok: number; nama: string; noHp: string | null };

type Barang = {
  idBarang: number;
  kodeBarcode: string | null;
  namaBarang: string;
  tipe: string;
  satuan: string;
  hargaJualAktif: number;
  hargaBeliTerakhir: number | null;
};

type Penerimaan = {
  idPenerimaan: number;
  tanggal: string;
  jenis: string;
  total: number;
  namaPemasok: string;
};

type ItemTerima = {
  kunci: string;
  idBarang: number;
  namaItem: string;
  satuan: string;
  tipe: string;
  /** Teks isian; baru diubah menjadi angka saat dihitung dan disimpan. */
  jumlah: string;
  hargaBeli: string;
  /** Hanya pembanding untuk peringatan salah ketik. */
  hargaJual: number;
  tglKedaluwarsa: string;
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const LABEL_JENIS: Record<JenisPenerimaan, string> = {
  tunai: "Tunai",
  kredit: "Kredit",
  titipan: "Titipan",
};

export default function HalamanPenerimaan() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat…</p>}>
      <LayarPenerimaan />
    </Suspense>
  );
}

function LayarPenerimaan() {
  const cariAwal = useSearchParams().get("cari") ?? "";
  const [pemasok, setPemasok] = useState<Pemasok[]>([]);
  const [idPemasok, setIdPemasok] = useState<number | "">("");
  const [jenis, setJenis] = useState<JenisPenerimaan>("tunai");
  const [jatuhTempo, setJatuhTempo] = useState("");
  const [items, setItems] = useState<ItemTerima[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [versiPemasok, setVersiPemasok] = useState(0);
  const [versiRiwayat, setVersiRiwayat] = useState(0);
  const { pengguna } = usePenggunaAktif();
  const bolehUbah = izinkan(pengguna?.peran, SUMBER_DAYA.PENERIMAAN, "ubah");

  const total = useMemo(
    () => items.reduce((t, i) => t + Math.round(Number(i.hargaBeli) * Number(i.jumlah)), 0),
    [items],
  );

  useEffect(() => {
    let batal = false;
    ambilJson<{ pemasok: Pemasok[] }>("/api/pemasok")
      .then((data) => {
        if (batal) return;
        setPemasok(data.pemasok);
        setIdPemasok((lama) => (lama === "" ? (data.pemasok[0]?.idPemasok ?? "") : lama));
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(pesanGalat(e));
      });
    return () => {
      batal = true;
    };
  }, [versiPemasok]);

  function tambahBarang(b: Barang) {
    setItems((lama) => {
      if (lama.some((i) => i.idBarang === b.idBarang)) return lama;
      return [
        ...lama,
        {
          kunci: String(b.idBarang),
          idBarang: b.idBarang,
          namaItem: b.namaBarang,
          satuan: b.satuan,
          tipe: b.tipe,
          jumlah: "1",
          // Harga beli lama disembunyikan dari Kasir: diisi dari nota, bukan dianggap 0.
          hargaBeli: b.hargaBeliTerakhir ? String(b.hargaBeliTerakhir) : "",
          hargaJual: b.hargaJualAktif,
          tglKedaluwarsa: "",
        },
      ];
    });
  }

  function ubahItem(kunci: string, perubahan: Partial<ItemTerima>) {
    setItems((lama) => lama.map((i) => (i.kunci === kunci ? { ...i, ...perubahan } : i)));
  }

  async function simpan() {
    if (!idPemasok) return setGalat("Pilih pemasok dulu.");
    if (items.length === 0) return setGalat("Tambahkan minimal satu barang.");
    for (const i of items) {
      if (!(Number(i.jumlah) > 0)) return setGalat(`Isi jumlah ${i.namaItem}.`);
      if (i.hargaBeli.trim() === "" || !Number.isInteger(Number(i.hargaBeli))) {
        return setGalat(`Isi harga beli ${i.namaItem} dalam rupiah bulat.`);
      }
      const tolak = galatHargaBeli(i.tipe, Number(i.hargaBeli));
      if (tolak) return setGalat(`${i.namaItem}: ${tolak}.`);
    }
    setMemuat(true);
    setGalat(null);
    setSukses(null);
    try {
      const data = await kirimJson<{ idPenerimaan: number; total: number }>("/api/penerimaan", {
        idPemasok,
        jenis,
        jatuhTempo: jenis === "kredit" && jatuhTempo ? jatuhTempo : null,
        items: items.map((i) => ({
          idBarang: i.idBarang,
          jumlah: Number(i.jumlah),
          hargaBeli: Number(i.hargaBeli),
          tglKedaluwarsa: i.tglKedaluwarsa || null,
        })),
      });
      const stok = items
        .filter((i) => i.tipe !== "jasa")
        .map((i) => `${i.namaItem} +${formatJumlah(i.jumlah)} ${i.satuan}`)
        .join(", ");
      setSukses(
        `Penerimaan #${data.idPenerimaan} tersimpan, total ${rupiah.format(data.total)}.` +
          (stok ? ` Stok bertambah: ${stok}.` : "") +
          (jenis === "kredit" ? " Hutang ke pemasok tercatat." : ""),
      );
      setItems([]);
      setJatuhTempo("");
      setVersiRiwayat((v) => v + 1);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center gap-2">
        <Ikon nama="penerimaan" className="h-6 w-6" />
        Penerimaan Barang
      </h1>

      {galat && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>}
      {sukses && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{sukses}</p>
      )}

      {bolehUbah && (
        <>
          <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <label className="text-sm font-medium text-zinc-700">Pemasok</label>
            <select
              value={idPemasok}
              onChange={(e) => setIdPemasok(Number(e.target.value))}
              className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
            >
              {pemasok.length === 0 && <option value="">Belum ada pemasok</option>}
              {pemasok.map((p) => (
                <option key={p.idPemasok} value={p.idPemasok}>
                  {p.nama}
                </option>
              ))}
            </select>

            <FormPemasokBaru onSelesai={() => setVersiPemasok((v) => v + 1)} />

            <label className="mt-2 text-sm font-medium text-zinc-700">Jenis penerimaan</label>
            <div className="grid grid-cols-3 gap-2">
              {JENIS_PENERIMAAN.map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setJenis(j)}
                  className={`min-h-11 rounded-lg border text-sm font-medium transition-colors ${
                    jenis === j
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  {LABEL_JENIS[j]}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500">
              Tunai = dibayar sekarang. Kredit = dibayar nanti (menjadi hutang ke pemasok). Titipan =
              barang titip dari pemasok, dibayar setelah laku.
            </p>

            {jenis === "kredit" && (
              <>
                <label className="text-sm font-medium text-zinc-700">Jatuh tempo (opsional)</label>
                <input
                  type="date"
                  value={jatuhTempo}
                  onChange={(e) => setJatuhTempo(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                />
              </>
            )}
          </section>

          <CariBarang awal={cariAwal} onPilih={tambahBarang} />

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Ikon nama="barang" className="h-5 w-5" />
              Daftar barang diterima
            </h2>
            {items.length === 0 ? (
              <p className="rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-500">
                Belum ada barang.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {items.map((i) => {
                  const peringatan = peringatanPenerimaan(i.tipe, i.hargaJual, Number(i.hargaBeli));
                  return (
                  <li key={i.kunci} className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">
                        {i.namaItem}{" "}
                        <span className="text-xs text-zinc-500">({i.satuan})</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setItems((lama) => lama.filter((x) => x.kunci !== i.kunci))}
                        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        <Ikon nama="hapus" className="h-4 w-4" />
                        Hapus
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div className="flex flex-col">
                        <label
                          htmlFor={`jumlah-${i.kunci}`}
                          className="text-xs font-medium text-zinc-500"
                        >
                          Jumlah
                        </label>
                        <input
                          id={`jumlah-${i.kunci}`}
                          inputMode="decimal"
                          type="number"
                          min={0}
                          step="0.001"
                          value={i.jumlah}
                          onChange={(e) => ubahItem(i.kunci, { jumlah: e.target.value })}
                          className="min-h-11 rounded-lg border border-zinc-300 bg-white px-2 text-zinc-900"
                        />
                      </div>
                      <div className="flex flex-col">
                        <label
                          htmlFor={`harga-${i.kunci}`}
                          className="text-xs font-medium text-zinc-500"
                        >
                          Harga beli per {i.satuan}
                        </label>
                        <input
                          id={`harga-${i.kunci}`}
                          inputMode="numeric"
                          type="number"
                          min={0}
                          value={i.hargaBeli}
                          onChange={(e) => ubahItem(i.kunci, { hargaBeli: e.target.value })}
                          className="min-h-11 rounded-lg border border-zinc-300 bg-white px-2 text-zinc-900"
                        />
                      </div>
                      <div className="flex flex-col">
                        <label className="text-xs font-medium text-zinc-500">Kedaluwarsa</label>
                        <input
                          type="date"
                          value={i.tglKedaluwarsa}
                          onChange={(e) => ubahItem(i.kunci, { tglKedaluwarsa: e.target.value })}
                          className="min-h-11 rounded-lg border border-zinc-300 bg-white px-2 text-zinc-900"
                        />
                      </div>
                    </div>
                    {peringatan && (
                      <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                        <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0" />
                        {peringatan}
                        {i.hargaJual > 0 && ` (Harga jual ${rupiah.format(i.hargaJual)})`}
                      </p>
                    )}
                  </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <Ikon nama="keuangan" className="h-6 w-6 text-emerald-700" />
              <div>
                <p className="text-sm text-zinc-500">Total</p>
                <p className="text-xl font-bold">{rupiah.format(total)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={simpan}
              disabled={memuat || items.length === 0}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              <Ikon nama="centang" className="h-4 w-4" />
              {memuat ? "Menyimpan…" : "Simpan Penerimaan"}
            </button>
          </div>
        </>
      )}

      <DaftarPenerimaan key={versiRiwayat} />
    </div>
  );
}

function DaftarPenerimaan() {
  const [daftar, setDaftar] = useState<Penerimaan[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    ambilJson<{ penerimaan: Penerimaan[] }>("/api/penerimaan?limit=50")
      .then((data) => {
        if (!batal) setDaftar(data.penerimaan);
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

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Ikon nama="penerimaan" className="h-5 w-5" />
        Riwayat penerimaan
      </h2>

      {galat && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-emerald-50 text-emerald-900">
            <tr>
              <th className="px-3 py-3 font-semibold">Tanggal</th>
              <th className="px-3 py-3 font-semibold">Pemasok</th>
              <th className="px-3 py-3 font-semibold">Jenis</th>
              <th className="px-3 py-3 font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((p) => (
              <tr key={p.idPenerimaan} className="border-t border-zinc-100">
                <td className="px-3 py-3 text-zinc-600">{p.tanggal}</td>
                <td className="px-3 py-3 font-medium text-zinc-900">{p.namaPemasok}</td>
                <td className="px-3 py-3 text-zinc-600">
                  {LABEL_JENIS[p.jenis as JenisPenerimaan] ?? p.jenis}
                </td>
                <td className="px-3 py-3 font-medium">{rupiah.format(p.total)}</td>
              </tr>
            ))}
            {daftar.length === 0 && !memuat && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-zinc-500">
                  Belum ada penerimaan.
                </td>
              </tr>
            )}
            {memuat && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-zinc-500">
                  Memuat…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CariBarang({ awal, onPilih }: { awal: string; onPilih: (b: Barang) => void }) {
  const [q, setQ] = useState(awal);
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
          placeholder="Cari barang untuk diterima…"
          className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-4 text-zinc-900"
        />
      </div>
      {galat && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {galat}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {hasil.slice(0, 6).map((b) => (
          <button
            key={b.idBarang}
            type="button"
            onClick={() => onPilih(b)}
            className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-left text-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50"
          >
            <span className="font-medium text-zinc-900">{b.namaBarang}</span>
            {b.hargaBeliTerakhir !== null && (
              <span className="shrink-0 text-xs text-zinc-500">
                beli terakhir {rupiah.format(b.hargaBeliTerakhir)}
              </span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}

function FormPemasokBaru({ onSelesai }: { onSelesai: () => void }) {
  const [buka, setBuka] = useState(false);
  const [nama, setNama] = useState("");
  const [noHp, setNoHp] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function simpan() {
    if (!nama.trim()) return setGalat("Nama pemasok wajib diisi.");
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch("/api/pemasok", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama, noHp }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal menambah pemasok.");
        return;
      }
      setNama("");
      setNoHp("");
      setBuka(false);
      onSelesai();
    } catch {
      setGalat("Tidak bisa menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        className="inline-flex min-h-11 self-start items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-white px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
      >
        <Ikon nama="tambah" className="h-4 w-4" />
        + Tambah pemasok baru
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
      <input
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="Nama pemasok"
        className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
      />
      <input
        value={noHp}
        onChange={(e) => setNoHp(e.target.value)}
        placeholder="No. HP (opsional)"
        className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
      />
      {galat && <p className="text-sm text-red-700">{galat}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setBuka(false)}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100"
        >
          <Ikon nama="tutup" className="h-4 w-4" />
          Batal
        </button>
        <button
          type="button"
          onClick={simpan}
          disabled={memuat}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          <Ikon nama="centang" className="h-4 w-4" />
          {memuat ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
    </div>
  );
}
