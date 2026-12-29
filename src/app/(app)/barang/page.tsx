"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import PemindaiBarcode from "@/components/PemindaiBarcode";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { formatJumlah } from "@/lib/angka";
import { galatHargaBeli, galatHargaJual, peringatanHarga } from "@/lib/domain/harga";
import { ambilDenganAsal, ambilJson, kirimJson, pesanGalat } from "@/lib/klienApi";

type Barang = {
  idBarang: number;
  kodeBarcode: string | null;
  namaBarang: string;
  namaLini: string;
  idLini: number;
  tipe: string;
  satuan: string;
  hargaJualAktif: number;
  hargaBeliTerakhir: number | null;
  stokMinimum: number;
  cepatRusak: boolean;
  favorit: boolean;
  stokTotal: number;
};

type SaringanHarga = "" | "beli_kosong" | "jual_kosong";

const SARINGAN: { nilai: SaringanHarga; label: string }[] = [
  { nilai: "", label: "Semua barang" },
  { nilai: "beli_kosong", label: "Harga beli kosong" },
  { nilai: "jual_kosong", label: "Harga jual Rp 0" },
];

type Lini = { idLini: number; namaLini: string };

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export default function HalamanBarang() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat…</p>}>
      <LayarBarang />
    </Suspense>
  );
}

function LayarBarang() {
  const parameter = useSearchParams();
  const { pengguna } = usePenggunaAktif();
  const peran = pengguna?.peran;
  const [q, setQ] = useState("");
  const [saringan, setSaringan] = useState<SaringanHarga>("");
  const [barang, setBarang] = useState<Barang[]>([]);
  const [total, setTotal] = useState(0);
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [dariSalinan, setDariSalinan] = useState(false);
  const [diubah, setDiubah] = useState<{ barang: Barang; bagian: "data" | "harga" } | null>(null);
  const [tambahBaru, setTambahBaru] = useState(parameter.get("tambah") === "1");

  const cari = useCallback(async (kata: string, harga: SaringanHarga) => {
    setMemuat(true);
    setGalat(null);
    try {
      const hasil = await ambilDenganAsal<{ barang: Barang[]; total: number }>(
        `/api/barang?q=${encodeURIComponent(kata)}&limit=1000${harga ? `&harga=${harga}` : ""}`,
      );
      setBarang(hasil.data.barang);
      setTotal(hasil.data.total);
      setDariSalinan(hasil.dariSalinan);
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void cari(q, saringan), 300);
    return () => clearTimeout(timer);
  }, [q, saringan, cari]);

  const bolehUbahHarga = izinkan(peran, SUMBER_DAYA.HARGA_BARANG, "ubah");
  const bolehTambah = izinkan(peran, SUMBER_DAYA.MASTER_BARANG, "ubah");
  const bolehTerima = izinkan(peran, SUMBER_DAYA.PENERIMAAN, "ubah");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <Ikon nama="barang" className="h-6 w-6" />
          Cek Stok &amp; Barang
        </h1>
        {bolehTambah && (
          <button
            type="button"
            onClick={() => setTambahBaru(true)}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Ikon nama="tambah" className="h-5 w-5" />
            Tambah Barang Baru
          </button>
        )}
      </div>

      <p className="text-sm text-zinc-500">Ketik nama atau barcode untuk melihat stok dan harga.</p>

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari nama atau barcode…"
        className="min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
      />

      {bolehUbahHarga && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Saring harga">
          {SARINGAN.map((s) => (
            <button
              key={s.nilai}
              type="button"
              aria-pressed={saringan === s.nilai}
              onClick={() => setSaringan(s.nilai)}
              className={`min-h-11 rounded-lg border px-3 text-sm font-semibold transition-colors ${
                saringan === s.nilai
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {galat && (
        <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          {galat}
        </p>
      )}

      {pesan && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800"
        >
          <Ikon nama="centang" className="h-4 w-4 shrink-0" />
          {pesan}
        </p>
      )}

      {dariSalinan && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          Sinyal lemah: ini data terakhir yang tersimpan di HP. Stok bisa sudah berubah.
        </p>
      )}

      <p className="text-sm text-zinc-500">
        {memuat
          ? "Memuat…"
          : total > barang.length
            ? `Tampil ${barang.length} dari ${total} barang. Ketik nama untuk mencari yang lain.`
            : `${barang.length} barang ditemukan`}
      </p>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-emerald-50 text-emerald-900">
            <tr>
              <th className="px-3 py-3 font-semibold">Nama</th>
              <th className="px-3 py-3 font-semibold">Lini</th>
              <th className="px-3 py-3 font-semibold">Stok</th>
              <th className="px-3 py-3 font-semibold">Harga Jual</th>
              <th className="px-3 py-3 font-semibold">Harga Beli</th>
              {bolehUbahHarga && <th className="px-3 py-3 font-semibold">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {barang.map((b) => (
              <tr key={b.idBarang} className="border-t border-zinc-100">
                <td className="px-3 py-3">
                  <span className="font-medium text-zinc-900">{b.namaBarang}</span>{" "}
                  {b.tipe === "jasa" && (
                    <span className="ml-1 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 align-middle text-xs font-medium text-amber-900">
                      Jasa
                    </span>
                  )}{" "}
                  {b.favorit && (
                    <span className="ml-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 align-middle text-xs font-medium text-emerald-900">
                      Favorit
                    </span>
                  )}
                  {b.kodeBarcode && (
                    <span className="block text-xs text-zinc-500">{b.kodeBarcode}</span>
                  )}
                </td>
                <td className="px-3 py-3 text-zinc-600">{b.namaLini}</td>
                <td className="px-3 py-3">
                  {b.tipe === "jasa" ? "—" : `${formatJumlah(b.stokTotal)} ${b.satuan}`}
                  {b.tipe !== "jasa" && b.stokTotal <= 0 && bolehTerima && (
                    <Link
                      href={`/penerimaan?cari=${encodeURIComponent(b.namaBarang)}`}
                      className="flex min-h-11 items-center text-sm font-semibold text-emerald-700 underline"
                    >
                      Isi stok
                    </Link>
                  )}
                </td>
                <td className="px-3 py-3 font-medium">{rupiah.format(b.hargaJualAktif)}</td>
                <td className="px-3 py-3 text-zinc-600">
                  {b.hargaBeliTerakhir === null ? "—" : rupiah.format(b.hargaBeliTerakhir)}
                </td>
                {bolehUbahHarga && (
                  <td className="px-3 py-3">
                    <div className="flex gap-2">
                      {(["data", "harga"] as const).map((bagian) => (
                        <button
                          key={bagian}
                          type="button"
                          onClick={() => setDiubah({ barang: b, bagian })}
                          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold whitespace-nowrap text-zinc-700 transition-colors hover:bg-zinc-100"
                        >
                          {bagian === "data" ? "Ubah Barang" : "Ubah Harga"}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {barang.length === 0 && !memuat && (
              <tr>
                <td
                  colSpan={bolehUbahHarga ? 6 : 5}
                  className="px-3 py-8 text-center text-zinc-500"
                >
                  Tidak ada barang.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {diubah?.bagian === "harga" && (
        <DialogUbahHarga
          barang={diubah.barang}
          onTutup={() => setDiubah(null)}
          onSukses={() => {
            setPesan(`Harga ${diubah.barang.namaBarang} tersimpan.`);
            setDiubah(null);
            void cari(q, saringan);
          }}
        />
      )}

      {(diubah?.bagian === "data" || (tambahBaru && bolehTambah)) && (
        <DialogBarang
          barang={diubah?.barang ?? null}
          onTutup={() => {
            setDiubah(null);
            setTambahBaru(false);
          }}
          onSukses={(teks) => {
            setPesan(teks);
            setDiubah(null);
            setTambahBaru(false);
            void cari(q, saringan);
          }}
        />
      )}
    </div>
  );
}

function DialogUbahHarga({
  barang,
  onTutup,
  onSukses,
}: {
  barang: Barang;
  onTutup: () => void;
  onSukses: () => void;
}) {
  const [hargaJual, setHargaJual] = useState(String(barang.hargaJualAktif));
  const [hargaBeli, setHargaBeli] = useState(
    barang.hargaBeliTerakhir === null ? "0" : String(barang.hargaBeliTerakhir),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function simpan() {
    const tolak =
      galatHargaJual(barang.tipe, Number(hargaJual)) ?? galatHargaBeli(barang.tipe, Number(hargaBeli));
    if (tolak) return setGalat(`${tolak}.`);
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch(`/api/barang/${barang.idBarang}/harga`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hargaJual: Number(hargaJual),
          hargaBeli: Number(hargaBeli),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal menyimpan harga.");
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
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Ikon nama="barang" className="h-5 w-5" />
          Ubah Harga
        </h2>
        <p className="mt-1 text-sm text-zinc-500">{barang.namaBarang}</p>

        <label htmlFor="ubah-harga-jual" className="mt-4 block text-sm font-medium text-zinc-700">
          Harga Jual (Rp)
        </label>
        <input
          id="ubah-harga-jual"
          type="number"
          inputMode="numeric"
          min={0}
          value={hargaJual}
          onChange={(e) => setHargaJual(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        />

        <label htmlFor="ubah-harga-beli" className="mt-3 block text-sm font-medium text-zinc-700">
          Harga Beli (Rp)
        </label>
        <input
          id="ubah-harga-beli"
          type="number"
          inputMode="numeric"
          min={0}
          value={hargaBeli}
          onChange={(e) => setHargaBeli(e.target.value)}
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        />

        {barang.tipe === "barang" && (
          <PeringatanHarga hargaJual={Number(hargaJual)} hargaBeli={Number(hargaBeli)} />
        )}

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
            onClick={simpan}
            disabled={memuat}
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

/** Peringatan salah ketik (D-05); tidak menghalangi penyimpanan. */
function PeringatanHarga({ hargaJual, hargaBeli }: { hargaJual: number; hargaBeli: number }) {
  const pesan = peringatanHarga(hargaJual, hargaBeli);
  if (!pesan) return null;
  return (
    <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
      <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0" />
      {pesan}
    </p>
  );
}

/** Form tambah barang baru, atau ubah data barang bila `barang` diisi. */
function DialogBarang({
  barang,
  onTutup,
  onSukses,
}: {
  barang: Barang | null;
  onTutup: () => void;
  onSukses: (pesan: string) => void;
}) {
  const [lini, setLini] = useState<Lini[]>([]);
  const [kodeBarcode, setKodeBarcode] = useState(barang?.kodeBarcode ?? "");
  const [namaBarang, setNamaBarang] = useState(barang?.namaBarang ?? "");
  const [idLini, setIdLini] = useState<number | "">(barang?.idLini ?? "");
  const [tipe, setTipe] = useState<"barang" | "jasa">(barang?.tipe === "jasa" ? "jasa" : "barang");
  const [satuan, setSatuan] = useState(barang?.satuan ?? "pcs");
  const [hargaJual, setHargaJual] = useState("");
  const [hargaBeli, setHargaBeli] = useState("");
  const [stokAwal, setStokAwal] = useState("");
  const [tglKedaluwarsa, setTglKedaluwarsa] = useState("");
  const [stokMinimum, setStokMinimum] = useState(String(Number(barang?.stokMinimum ?? 0)));
  const [cepatRusak, setCepatRusak] = useState(barang?.cepatRusak ?? false);
  const [favorit, setFavorit] = useState(barang?.favorit ?? false);
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [bukaScanner, setBukaScanner] = useState(false);

  useEffect(() => {
    ambilJson<{ lini: Lini[] }>("/api/lini")
      .then((data) => {
        setLini(data.lini);
        setIdLini((lama) => (lama === "" ? (data.lini[0]?.idLini ?? "") : lama));
      })
      .catch((e: unknown) => setGalat(pesanGalat(e)));
  }, []);

  async function simpan() {
    if (!namaBarang.trim()) return setGalat("Nama barang wajib diisi.");
    if (!idLini) return setGalat("Lini usaha wajib dipilih.");
    if (!satuan.trim()) return setGalat("Satuan wajib diisi.");

    const isiStok = tipe === "barang" ? Number(stokAwal || 0) : 0;
    if (!barang) {
      const tolak = galatHargaJual(tipe, Number(hargaJual)) ?? galatHargaBeli(tipe, Number(hargaBeli));
      if (tolak) return setGalat(`${tolak}.`);
    }

    setMemuat(true);
    setGalat(null);
    const data = {
      kodeBarcode: kodeBarcode.trim() || null,
      namaBarang: namaBarang.trim(),
      idLini,
      satuan: satuan.trim(),
      stokMinimum: Number(stokMinimum) || 0,
      cepatRusak,
      favorit,
    };
    try {
      if (barang) {
        await kirimJson(`/api/barang/${barang.idBarang}`, data, "PATCH");
        onSukses(`${data.namaBarang} tersimpan.`);
      } else {
        const hasil = await kirimJson<{ barang: { stokTotal: number } }>("/api/barang", {
          ...data,
          tipe,
          hargaJualAktif: Number(hargaJual) || 0,
          hargaBeliTerakhir: Number(hargaBeli) || 0,
          stokAwal: isiStok,
          tglKedaluwarsa: isiStok > 0 && tglKedaluwarsa ? tglKedaluwarsa : null,
        });
        onSukses(
          tipe === "jasa"
            ? `${data.namaBarang} tersimpan.`
            : `${data.namaBarang} tersimpan dengan stok ${formatJumlah(hasil.barang.stokTotal)} ${data.satuan}.`,
        );
      }
    } catch (e) {
      setGalat(pesanGalat(e));
    } finally {
      setMemuat(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
        <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Ikon nama="barang" className="h-5 w-5" />
            {barang ? "Ubah Barang" : "Tambah Barang Baru"}
          </h2>

          <div className="mt-4 flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700">Barcode (opsional)</label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={kodeBarcode}
                  onChange={(e) => setKodeBarcode(e.target.value)}
                  placeholder="EAN-13, QR, atau kosongkan"
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => setBukaScanner(true)}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
                >
                  <Ikon nama="pindai" className="h-4 w-4" />
                  Pindai
                </button>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Pindai untuk mengisi otomatis, atau ketik manual
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">Nama Barang *</label>
              <input
                type="text"
                value={namaBarang}
                onChange={(e) => setNamaBarang(e.target.value)}
                placeholder="Beras Premium 5kg"
                className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-zinc-700">Lini Usaha *</label>
                <select
                  value={idLini}
                  onChange={(e) => setIdLini(Number(e.target.value))}
                  className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                >
                  {lini.map((l) => (
                    <option key={l.idLini} value={l.idLini}>
                      {l.namaLini}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700">Tipe *</label>
                <select
                  value={tipe}
                  disabled={barang !== null}
                  onChange={(e) => setTipe(e.target.value as "barang" | "jasa")}
                  className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                >
                  <option value="barang">Barang</option>
                  <option value="jasa">Jasa</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">Satuan *</label>
              <input
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                placeholder="pcs, kg, liter, dll"
                className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
              />
            </div>

            {!barang && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="harga-jual" className="block text-sm font-medium text-zinc-700">
                    Harga Jual (Rp){tipe === "barang" && " *"}
                  </label>
                  <input
                    id="harga-jual"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={hargaJual}
                    onChange={(e) => setHargaJual(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                  />
                </div>

                <div>
                  <label htmlFor="harga-beli" className="block text-sm font-medium text-zinc-700">
                    Harga Beli (Rp){tipe === "barang" && " *"}
                  </label>
                  <input
                    id="harga-beli"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={hargaBeli}
                    onChange={(e) => setHargaBeli(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                  />
                </div>
              </div>
            )}

            {tipe === "barang" && !barang && (
              <PeringatanHarga hargaJual={Number(hargaJual)} hargaBeli={Number(hargaBeli)} />
            )}

            {barang &&
              (galatHargaJual(tipe, barang.hargaJualAktif) ??
                galatHargaBeli(tipe, barang.hargaBeliTerakhir ?? 0)) && (
                <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
                  <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0" />
                  Harga barang ini belum lengkap. Isi lewat tombol Ubah Harga.
                </p>
              )}

            {tipe === "barang" && !barang && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stok-awal" className="block text-sm font-medium text-zinc-700">
                    Stok sekarang di warung
                  </label>
                  <input
                    id="stok-awal"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.001"
                    value={stokAwal}
                    onChange={(e) => setStokAwal(e.target.value)}
                    placeholder="mis. 12"
                    className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                  />
                </div>
                <div>
                  <label htmlFor="kedaluwarsa" className="block text-sm font-medium text-zinc-700">
                    Kedaluwarsa (opsional)
                  </label>
                  <input
                    id="kedaluwarsa"
                    type="date"
                    value={tglKedaluwarsa}
                    onChange={(e) => setTglKedaluwarsa(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                  />
                </div>
              </div>
            )}

            {tipe === "barang" && barang && (
              <div className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700">
                <p>
                  Stok sekarang:{" "}
                  <span className="font-semibold">
                    {formatJumlah(barang.stokTotal)} {barang.satuan}
                  </span>
                </p>
                <p>
                  Barang baru datang? Catat di{" "}
                  <Link
                    href={`/penerimaan?cari=${encodeURIComponent(barang.namaBarang)}`}
                    className="font-semibold text-emerald-700 underline"
                  >
                    Penerimaan Barang
                  </Link>
                  . Jumlahnya salah? Betulkan di{" "}
                  <Link href="/opname" className="font-semibold text-emerald-700 underline">
                    Hitung Stok
                  </Link>
                  .
                </p>
              </div>
            )}

            {tipe === "barang" && (
              <div>
                <label htmlFor="stok-minimum" className="block text-sm font-medium text-zinc-700">
                  Ingatkan bila stok tinggal (stok minimum)
                </label>
                <input
                  id="stok-minimum"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.1"
                  value={stokMinimum}
                  onChange={(e) => setStokMinimum(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
                />
                <p className="mt-1 text-xs text-zinc-500">
                  Ini batas pengingat, bukan jumlah stok.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-x-6">
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={favorit}
                  onChange={(e) => setFavorit(e.target.checked)}
                  className="h-5 w-5 rounded border-zinc-300 text-emerald-600"
                />
                <span className="text-sm text-zinc-700">Favorit (tombol cepat di layar Jual)</span>
              </label>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={cepatRusak}
                  onChange={(e) => setCepatRusak(e.target.checked)}
                  className="h-5 w-5 rounded border-zinc-300 text-emerald-600"
                />
                <span className="text-sm text-zinc-700">Cepat Rusak</span>
              </label>
            </div>

            {galat && (
              <p className="flex items-center gap-2 text-sm font-medium text-red-700">
                <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
                {galat}
              </p>
            )}

            <div className="flex gap-2">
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
                onClick={simpan}
                disabled={memuat}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                <Ikon nama="centang" className="h-4 w-4" />
                {memuat ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {bukaScanner && (
        <PemindaiBarcode
          onTutup={() => setBukaScanner(false)}
          onHasil={(kode) => {
            setKodeBarcode(kode);
            setBukaScanner(false);
          }}
        />
      )}
    </>
  );
}
