"use client";

import { useCallback, useEffect, useState } from "react";
import Ikon from "@/components/Ikon";
import { izinkan, usePenggunaAktif } from "@/lib/auth/klien";
import { SUMBER_DAYA } from "@/lib/auth/izin";
import { LABEL_PERAN, SEMUA_PERAN, type NamaPeran } from "@/lib/auth/peran";

/**
 * Kelola Pengguna (UC17). Layar khusus Pemilik: daftar akun, tambah,
 * nonaktifkan/aktifkan, ganti peran, dan reset PIN (6 angka, disimpan hash).
 */

type Akun = {
  idPengguna: number;
  nama: string;
  username: string;
  aktif: boolean;
  peran: NamaPeran;
};

export default function HalamanPengguna() {
  const { pengguna } = usePenggunaAktif();
  const [daftar, setDaftar] = useState<Akun[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState<string | null>(null);
  const [versi, setVersi] = useState(0);
  const [tambah, setTambah] = useState(false);
  const [diubah, setDiubah] = useState<Akun | null>(null);

  const boleh = izinkan(pengguna?.peran, SUMBER_DAYA.KELOLA_PENGGUNA, "ubah");

  useEffect(() => {
    let batal = false;
    setMemuat(true);
    fetch("/api/pengguna")
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { pesan?: string };
          throw new Error(data.pesan ?? "Gagal memuat daftar akun.");
        }
        return (await res.json()) as { pengguna: Akun[] };
      })
      .then((data) => {
        if (!batal) setDaftar(data.pengguna);
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat daftar akun.");
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => {
      batal = true;
    };
  }, [versi]);

  const muatUlang = useCallback(() => setVersi((v) => v + 1), []);

  if (pengguna && !izinkan(pengguna.peran, SUMBER_DAYA.KELOLA_PENGGUNA)) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
        <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
        Halaman ini hanya untuk Pemilik.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <Ikon nama="akun" className="h-6 w-6" />
            Kelola Pengguna
          </h1>
          <p className="text-sm text-zinc-500">
            Tambah akun, ganti peran, nonaktifkan, dan reset PIN.
          </p>
        </div>
        {boleh && (
          <button
            type="button"
            onClick={() => setTambah(true)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Ikon nama="tambah" className="h-4 w-4" />
            Tambah Akun
          </button>
        )}
      </div>

      {galat && (
        <p className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          <Ikon nama="peringatan" className="h-4 w-4 shrink-0" />
          {galat}
        </p>
      )}

      <p className="text-sm text-zinc-500">{memuat ? "Memuat…" : `${daftar.length} akun`}</p>

      <ul className="flex flex-col gap-2">
        {daftar.map((a) => (
          <li
            key={a.idPengguna}
            className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-zinc-900">{a.nama}</p>
                <p className="text-xs text-zinc-500">@{a.username}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-medium text-emerald-700">
                  {LABEL_PERAN[a.peran]}
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                    a.aktif ? "bg-zinc-100 text-zinc-600" : "bg-red-50 text-red-700"
                  }`}
                >
                  {a.aktif ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            </div>

            {boleh && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDiubah(a)}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100"
                >
                  <Ikon nama="akun" className="h-4 w-4" />
                  Ganti Peran / Reset PIN
                </button>
                <TombolAktif akun={a} onSukses={muatUlang} />
              </div>
            )}
          </li>
        ))}
      </ul>

      {tambah && (
        <DialogTambah
          onTutup={() => setTambah(false)}
          onSukses={() => {
            setTambah(false);
            muatUlang();
          }}
        />
      )}

      {diubah && (
        <DialogUbah
          akun={diubah}
          onTutup={() => setDiubah(null)}
          onSukses={() => {
            setDiubah(null);
            muatUlang();
          }}
        />
      )}
    </div>
  );
}

function TombolAktif({ akun, onSukses }: { akun: Akun; onSukses: () => void }) {
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function ubah() {
    if (akun.aktif && !confirm(`Nonaktifkan akun ${akun.nama}?`)) return;
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch(`/api/pengguna/${akun.idPengguna}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aktif: !akun.aktif }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal mengubah status akun.");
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
    <span className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => void ubah()}
        disabled={memuat}
        className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
          akun.aktif
            ? "border-red-300 bg-white text-red-700 hover:bg-red-50"
            : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50"
        }`}
      >
        <Ikon nama={akun.aktif ? "tutup" : "centang"} className="h-4 w-4" />
        {akun.aktif ? "Nonaktifkan" : "Aktifkan"}
      </button>
      {galat && <span className="text-xs text-red-700">{galat}</span>}
    </span>
  );
}

function DialogTambah({ onTutup, onSukses }: { onTutup: () => void; onSukses: () => void }) {
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [peran, setPeran] = useState<NamaPeran>(SEMUA_PERAN[0]);
  const [pin, setPin] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function simpan() {
    if (!nama.trim()) return setGalat("Nama wajib diisi.");
    if (!/^\d{6}$/.test(pin)) return setGalat("PIN harus 6 angka.");
    setMemuat(true);
    setGalat(null);
    try {
      const res = await fetch("/api/pengguna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: nama.trim(), username: username.trim(), peran, pin }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal menambah akun.");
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
          <Ikon nama="akun" className="h-5 w-5" />
          Tambah Akun
        </h2>

        <label className="mt-4 block text-sm font-medium text-zinc-700">Nama *</label>
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="mis. Bu Sari"
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        />

        <label className="mt-3 block text-sm font-medium text-zinc-700">Username *</label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="mis. sari"
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        />

        <label className="mt-3 block text-sm font-medium text-zinc-700">Peran *</label>
        <select
          value={peran}
          onChange={(e) => setPeran(e.target.value as NamaPeran)}
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        >
          {SEMUA_PERAN.map((p) => (
            <option key={p} value={p}>
              {LABEL_PERAN[p]}
            </option>
          ))}
        </select>

        <label className="mt-3 block text-sm font-medium text-zinc-700">PIN (6 angka) *</label>
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          maxLength={6}
          placeholder="••••••"
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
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
            onClick={() => void simpan()}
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

function DialogUbah({
  akun,
  onTutup,
  onSukses,
}: {
  akun: Akun;
  onTutup: () => void;
  onSukses: () => void;
}) {
  const [peran, setPeran] = useState<NamaPeran>(akun.peran);
  const [pin, setPin] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function simpan() {
    if (pin && !/^\d{6}$/.test(pin)) return setGalat("PIN harus 6 angka.");
    setMemuat(true);
    setGalat(null);
    try {
      const muatan: { peran: NamaPeran; pin?: string } = { peran };
      if (pin) muatan.pin = pin;
      const res = await fetch(`/api/pengguna/${akun.idPengguna}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(muatan),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { pesan?: string };
        setGalat(data.pesan ?? "Gagal menyimpan perubahan.");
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
          <Ikon nama="akun" className="h-5 w-5" />
          Ubah Akun
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {akun.nama} · @{akun.username}
        </p>

        <label className="mt-4 block text-sm font-medium text-zinc-700">Peran</label>
        <select
          value={peran}
          onChange={(e) => setPeran(e.target.value as NamaPeran)}
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
        >
          {SEMUA_PERAN.map((p) => (
            <option key={p} value={p}>
              {LABEL_PERAN[p]}
            </option>
          ))}
        </select>

        <label className="mt-3 block text-sm font-medium text-zinc-700">
          Reset PIN (kosongkan bila tidak diubah)
        </label>
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          maxLength={6}
          placeholder="••••••"
          className="mt-1 min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900"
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
            onClick={() => void simpan()}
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
