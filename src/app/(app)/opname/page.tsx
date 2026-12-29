"use client";

import { useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { formatJumlah } from "@/lib/angka";
import { hitungSelisihOpname, LABEL_STATUS_OPNAME, type StatusOpname } from "@/lib/domain/opname";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { ambilJson, kirimJson, pesanGalat, useCariBarang } from "@/lib/klienApi";

/**
 * Stok opname (F16 / FR-11, BR-08).
 * Stok baru berubah setelah disetujui Pemilik; alasan selisih wajib.
 */

type Barang = {
  idBarang: number;
  namaBarang: string;
  satuan: string;
  tipe: string;
  stokTotal: number;
};

type ItemHitung = {
  kunci: string;
  idBarang: number;
  namaBarang: string;
  satuan: string;
  stokSistem: number;
  stokFisik: string;
  alasan: string;
};

type RincianOpname = {
  idBarang: number;
  namaBarang: string;
  satuan: string;
  stokSistem: number;
  stokFisik: number;
  selisih: number;
  alasan: string | null;
};

type Opname = {
  idOpname: number;
  tanggal: string;
  status: StatusOpname;
  items: RincianOpname[];
};

export default function HalamanOpname() {
  const [versi, setVersi] = useState(0);
  // Pesan disimpan di sini karena form & daftar dipasang ulang setelah menyimpan;
  // dulu pesannya ikut hilang sehingga stok tampak "tetap 0" tanpa sebab (K-02).
  const [pesan, setPesan] = useState<{ teks: string; selesai: boolean } | null>(null);
  const [idBaru, setIdBaru] = useState<number | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <Ikon nama="opname" className="h-6 w-6" />
        Hitung Stok
      </h1>
      <p className="text-sm text-zinc-500">
        Hitung stok fisik. Stok baru berubah setelah disetujui Pemilik.
      </p>
      {pesan && (
        <p
          role="status"
          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium ${
            pesan.selesai
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
        >
          <Ikon nama={pesan.selesai ? "centang" : "peringatan"} className="h-4 w-4 shrink-0" />
          {pesan.teks}
        </p>
      )}
      <FormOpname
        key={`form-${versi}`}
        onSukses={(idOpname) => {
          setPesan({
            teks: `Hitungan #${idOpname} tersimpan, tetapi stok BELUM berubah. Tekan Setujui untuk menerapkannya.`,
            selesai: false,
          });
          setIdBaru(idOpname);
          setVersi((v) => v + 1);
        }}
      />
      <DaftarOpname
        key={`daftar-${versi}`}
        langsungBuka={idBaru}
        onSukses={(idOpname) => {
          setPesan({ teks: `Hitungan #${idOpname} disetujui. Stok sudah berubah.`, selesai: true });
          setIdBaru(null);
          setVersi((v) => v + 1);
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Form hitung fisik
// ---------------------------------------------------------------------------

function FormOpname({ onSukses }: { onSukses: (idOpname: number) => void }) {
  const [items, setItems] = useState<ItemHitung[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  function tambahBarang(b: Barang) {
    setItems((lama) => {
      if (lama.some((i) => i.idBarang === b.idBarang)) return lama;
      return [
        ...lama,
        {
          kunci: String(b.idBarang),
          idBarang: b.idBarang,
          namaBarang: b.namaBarang,
          satuan: b.satuan,
          stokSistem: b.tipe === "jasa" ? 0 : b.stokTotal,
          stokFisik: String(b.tipe === "jasa" ? 0 : b.stokTotal),
          alasan: "",
        },
      ];
    });
    setGalat(null);
  }

  function ubah(kunci: string, perubahan: Partial<ItemHitung>) {
    setItems((lama) => lama.map((i) => (i.kunci === kunci ? { ...i, ...perubahan } : i)));
  }

  const adaSelisihTanpaAlasan = items.some(
    (i) => hitungSelisihOpname(i.stokSistem, Number(i.stokFisik || 0)) !== 0 && i.alasan.trim() === "",
  );

  async function simpan() {
    if (items.length === 0) return setGalat("Tambahkan minimal satu barang.");
    for (const i of items) {
      if (Number(i.stokFisik) < 0 || Number.isNaN(Number(i.stokFisik))) {
        return setGalat(`Stok fisik ${i.namaBarang} tidak valid.`);
      }
    }
    if (adaSelisihTanpaAlasan) return setGalat("Alasan wajib diisi untuk setiap barang yang berselisih.");
    setMemuat(true);
    setGalat(null);
    try {
      const { idOpname } = await kirimJson<{ idOpname: number }>("/api/opname", {
        items: items.map((i) => ({
          idBarang: i.idBarang,
          stokFisik: Number(i.stokFisik),
          alasan: i.alasan.trim() || null,
        })),
      });
      onSukses(idOpname);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }

  return (
    <>
      <CariBarang onPilih={tambahBarang} />

      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Ikon nama="opname" className="h-5 w-5" />
          Barang dihitung
        </h2>
        {items.length === 0 ? (
          <p className="rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-500">
            Belum ada barang. Cari barang di atas.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((i) => {
              const selisih = hitungSelisihOpname(i.stokSistem, Number(i.stokFisik || 0));
              return (
                <li
                  key={i.kunci}
                  className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">
                      {i.namaBarang} <span className="text-xs text-zinc-500">({i.satuan})</span>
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

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="flex flex-col">
                      <label className="text-xs font-medium text-zinc-500">Stok sistem</label>
                      <p className="min-h-11 rounded-lg bg-zinc-100 px-3 py-3 font-medium text-zinc-900">
                        {formatJumlah(i.stokSistem)}
                      </p>
                    </div>
                    <div className="flex flex-col">
                      <label className="text-xs font-medium text-zinc-500">Stok fisik</label>
                      <input
                        type="number"
                        min={0}
                        step="0.001"
                        value={i.stokFisik}
                        onChange={(e) => ubah(i.kunci, { stokFisik: e.target.value })}
                        className="min-h-11 rounded-lg border border-zinc-300 bg-white px-2 text-zinc-900"
                      />
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold ${
                      selisih === 0 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    <span>Selisih</span>
                    <span>{selisih > 0 ? `+${formatJumlah(selisih)}` : formatJumlah(selisih)}</span>
                  </div>

                  {selisih !== 0 && (
                    <>
                      <label className="text-xs font-medium text-zinc-500">Alasan selisih (wajib)</label>
                      <input
                        value={i.alasan}
                        onChange={(e) => ubah(i.kunci, { alasan: e.target.value })}
                        placeholder="mis. susut, rusak, salah catat"
                        className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                      />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {galat && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>}

      <button
        type="button"
        onClick={() => void simpan()}
        disabled={memuat || items.length === 0}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
      >
        <Ikon nama="centang" className="h-4 w-4" />
        {memuat ? "Menyimpan…" : "Simpan Opname"}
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
          placeholder="Cari barang untuk dihitung…"
          className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white pl-10 pr-4 text-zinc-900"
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
              className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-left text-sm transition-colors hover:border-emerald-500 hover:bg-emerald-50"
            >
              <span className="font-medium text-zinc-900">{b.namaBarang}</span>
              <span className="shrink-0 text-xs text-zinc-500">
                stok sistem {formatJumlah(b.stokTotal)} {b.satuan}
              </span>
            </button>
          ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Daftar opname + persetujuan
// ---------------------------------------------------------------------------

function DaftarOpname({
  langsungBuka,
  onSukses,
}: {
  /** Opname yang baru disimpan: konfirmasi Setujui langsung dibuka. */
  langsungBuka: number | null;
  onSukses: (idOpname: number) => void;
}) {
  const { pengguna } = usePenggunaAktif();
  const [daftar, setDaftar] = useState<Opname[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [pilih, setPilih] = useState<Opname | null>(null);

  const bisaSetujui = izinkan(pengguna?.peran, SUMBER_DAYA.OPNAME_SETUJUI, "ubah");

  useEffect(() => {
    let batal = false;
    ambilJson<{ opname: Opname[] }>("/api/opname")
      .then(({ opname }) => {
        if (batal) return;
        setDaftar(opname);
        if (bisaSetujui) {
          setPilih(opname.find((o) => o.idOpname === langsungBuka && o.status === "menunggu") ?? null);
        }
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
  }, [bisaSetujui, langsungBuka]);

  if (memuat) return <p className="text-sm text-zinc-500">Memuat…</p>;
  if (galat) return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{galat}</p>;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Ikon nama="log" className="h-5 w-5" />
        Riwayat Opname
      </h2>
      {daftar.length === 0 ? (
        <p className="rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-500">
          Belum ada opname.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {daftar.map((o) => (
            <li key={o.idOpname} className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium">Opname #{o.idOpname}</p>
                  <p className="text-xs text-zinc-500">
                    {o.tanggal} · {o.items.length} barang
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    o.status === "disetujui"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {LABEL_STATUS_OPNAME[o.status]}
                </span>
              </div>

              <ul className="flex flex-col gap-1 text-sm">
                {o.items.map((r) => (
                  <li key={r.idBarang} className="flex justify-between gap-2 text-zinc-600">
                    <span>
                      {r.namaBarang}
                      {r.alasan ? <span className="text-xs text-zinc-500"> · {r.alasan}</span> : null}
                    </span>
                    <span className={r.selisih === 0 ? "text-zinc-500" : "font-medium text-amber-700"}>
                      {r.selisih > 0 ? `+${formatJumlah(r.selisih)}` : formatJumlah(r.selisih)}{" "}
                      {r.satuan}
                    </span>
                  </li>
                ))}
              </ul>

              {o.status === "menunggu" && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500">
                    {bisaSetujui ? "Perlu persetujuan Anda." : "Menunggu Pemilik."}
                  </span>
                  {bisaSetujui && (
                    <button
                      type="button"
                      onClick={() => setPilih(o)}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Ikon nama="centang" className="h-4 w-4" />
                      Setujui
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {pilih && (
        <DialogSetujui
          opname={pilih}
          onTutup={() => setPilih(null)}
          onSukses={() => onSukses(pilih.idOpname)}
        />
      )}
    </section>
  );
}

function DialogSetujui({
  opname,
  onTutup,
  onSukses,
}: {
  opname: Opname;
  onTutup: () => void;
  onSukses: () => void;
}) {
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  const ringkas = opname.items.filter((i) => i.selisih !== 0).length;

  async function setujui() {
    setMemuat(true);
    setGalat(null);
    try {
      await ambilJson(`/api/opname/${opname.idOpname}/setujui`, { method: "POST" });
      onSukses();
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
          <Ikon nama="centang" className="h-5 w-5" />
          Setujui Opname #{opname.idOpname}
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {ringkas} barang akan disesuaikan stoknya. Tindakan ini tercatat di log aktivitas.
        </p>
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
            onClick={() => void setujui()}
            disabled={memuat}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <Ikon nama="centang" className="h-4 w-4" />
            {memuat ? "Memproses…" : "Setujui & Sesuaikan Stok"}
          </button>
        </div>
      </div>
    </div>
  );
}
