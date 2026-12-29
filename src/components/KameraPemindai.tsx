"use client";

import { useEffect, useRef, useState } from "react";
import { modeUkur } from "@/lib/pemindai/debug";
import {
  aturSenter,
  aturZoom,
  bukaKamera,
  kameraBerikutnya,
  pesanGalatKamera,
  siapkanTrack,
  simpanKamera,
  type FiturKamera,
} from "@/lib/pemindai/kamera";
import { gantiBilaRusak, siapkanPembaca, type Pembaca } from "@/lib/pemindai/pembaca";
import { PenyaringPindai } from "@/lib/pemindai/penyaring";
import { BINGKAI, hitungArea, LEBAR_BACA_MAKS } from "@/lib/pemindai/roi";

/** Jarak antar-pembacaan; bingkai di antaranya dilewati. */
const JEDA_BACA_MS = 120;

type Ukuran = { siap?: number; baca?: number; rata?: number; pembaca?: string; video?: string };

type VideoDenganCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (id: number) => void;
};

/**
 * Kamera pemindai yang tetap hidup selama komponen terpasang (F02 / FR-03, K-01).
 *
 * Kamera dibuka sekali. `aktif` hanya menjeda pembacaan, tidak menutup kamera,
 * sehingga barang berikutnya bisa langsung dipindai. `onHasil` dipanggil untuk
 * setiap barcode yang lolos penyaring anti-dobel; komponen ini tidak pernah
 * membuat barang.
 */
export default function KameraPemindai({
  aktif,
  onHasil,
  dikenal,
  className = "h-56",
}: {
  aktif: boolean;
  onHasil: (kode: string) => void;
  /** Kode yang tidak dikenal harus terbaca dua kali agar salah baca tersaring. */
  dikenal?: (kode: string) => boolean;
  className?: string;
}) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const panggil = useRef({ onHasil, dikenal });
  const penyaring = useRef(new PenyaringPindai());
  const mulaiUkur = useRef<number | null>(null);

  const [percobaan, setPercobaan] = useState(0);
  const [siap, setSiap] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [fitur, setFitur] = useState<FiturKamera>({ senter: false, zoom: [] });
  const [senter, setSenter] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [adaKameraLain, setAdaKameraLain] = useState(false);
  const [ukur] = useState(modeUkur);
  const [ukuran, setUkuran] = useState<Ukuran>({});

  useEffect(() => {
    panggil.current = { onHasil, dikenal };
  }, [onHasil, dikenal]);

  // Kamera: dibuka sekali per pemasangan (atau saat Coba Lagi / ganti kamera).
  useEffect(() => {
    let batal = false;
    let stream: MediaStream | null = null;
    const awal = performance.now();
    const cobaLagi = () => setPercobaan((n) => n + 1);

    async function mulai() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw Object.assign(new Error(), { name: "TidakAmanError" });
        }
        // Pembaca disiapkan bersamaan supaya tidak menambah waktu tunggu.
        void siapkanPembaca();
        stream = await bukaKamera();
        const video = videoRef.current;
        // Layar keburu ditutup: stream yang baru jadi tetap harus dimatikan.
        if (batal || !video) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const [track] = stream.getVideoTracks();
        trackRef.current = track;
        // Android bisa mengambil kamera saat layar terkunci atau ada telepon.
        track.addEventListener("ended", cobaLagi);
        video.srcObject = stream;
        await video.play();
        if (batal) return;
        setSiap(true);
        setGalat(null);
        setSenter(false);
        setZoom(1);
        setUkuran((u) => ({
          ...u,
          siap: Math.round(performance.now() - awal),
          video: `${video.videoWidth}×${video.videoHeight}`,
        }));
        setFitur(await siapkanTrack(track));
        const daftar = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (!batal) setAdaKameraLain(kameraBerikutnya(daftar) !== null);
      } catch (e) {
        if (!batal) setGalat(pesanGalatKamera(e));
      }
    }
    void mulai();

    return () => {
      batal = true;
      trackRef.current?.removeEventListener("ended", cobaLagi);
      trackRef.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      setSiap(false);
    };
  }, [percobaan]);

  // Pembacaan: satu per satu, tidak pernah menumpuk.
  useEffect(() => {
    const video = videoRef.current as VideoDenganCallback | null;
    const wadah = wadahRef.current;
    if (!siap || !aktif || !video || !wadah) return;

    let berhenti = false;
    let sibuk = false;
    let terakhir = 0;
    let jadwal = 0;
    let galatBeruntun = 0;
    let pembaca: Pembaca | null = null;
    const lama: number[] = [];
    const kanvas = document.createElement("canvas");
    const ctx = kanvas.getContext("2d", { willReadFrequently: true });
    mulaiUkur.current = performance.now();
    void video.play().catch(() => undefined);

    const jadwalkan = () => {
      if (berhenti) return;
      jadwal = video.requestVideoFrameCallback
        ? video.requestVideoFrameCallback(langkah)
        : requestAnimationFrame(langkah);
    };

    async function baca() {
      if (!video || !wadah || !ctx) return;
      pembaca ??= await siapkanPembaca();
      const area = hitungArea(
        { lebar: video.videoWidth, tinggi: video.videoHeight },
        { lebar: wadah.clientWidth, tinggi: wadah.clientHeight },
      );
      if (area.lebar === 0) return;
      const skala = Math.min(1, LEBAR_BACA_MAKS / area.lebar);
      kanvas.width = Math.round(area.lebar * skala);
      kanvas.height = Math.round(area.tinggi * skala);
      ctx.drawImage(
        video,
        area.x,
        area.y,
        area.lebar,
        area.tinggi,
        0,
        0,
        kanvas.width,
        kanvas.height,
      );

      const t0 = performance.now();
      let kode: string | null = null;
      try {
        kode = await pembaca.baca(kanvas);
        galatBeruntun = 0;
      } catch {
        galatBeruntun += 1;
        const baru = await gantiBilaRusak(pembaca, galatBeruntun);
        if (baru !== pembaca) galatBeruntun = 0;
        pembaca = baru;
      }
      const kini = performance.now();
      lama.push(kini - t0);
      if (lama.length > 20) lama.shift();
      if (berhenti || !kode) return;

      const { onHasil: kirim, dikenal: cek } = panggil.current;
      if (!penyaring.current.terima(kode, kini, cek ? cek(kode) : false)) return;
      const waktuBaca =
        mulaiUkur.current === null ? undefined : Math.round(kini - mulaiUkur.current);
      mulaiUkur.current = null;
      const nama = pembaca.nama;
      setUkuran((u) => ({
        ...u,
        baca: waktuBaca ?? u.baca,
        rata: Math.round(lama.reduce((t, n) => t + n, 0) / lama.length),
        pembaca: nama,
      }));
      kirim(kode);
    }

    function langkah() {
      const kini = performance.now();
      if (!sibuk && kini - terakhir >= JEDA_BACA_MS) {
        sibuk = true;
        terakhir = kini;
        void baca().finally(() => {
          sibuk = false;
        });
      }
      jadwalkan();
    }
    jadwalkan();

    return () => {
      berhenti = true;
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(jadwal);
      else cancelAnimationFrame(jadwal);
    };
  }, [siap, aktif]);

  async function gantiKamera() {
    const daftar = await navigator.mediaDevices.enumerateDevices();
    const berikut = kameraBerikutnya(daftar, trackRef.current?.getSettings().deviceId);
    if (!berikut) return;
    simpanKamera(berikut.deviceId);
    setPercobaan((n) => n + 1);
  }

  async function gantiSenter() {
    const track = trackRef.current;
    if (!track) return;
    await aturSenter(track, !senter).then(
      () => setSenter(!senter),
      () => undefined,
    );
  }

  async function gantiZoom() {
    const track = trackRef.current;
    if (!track) return;
    const berikut = fitur.zoom[(fitur.zoom.indexOf(zoom) + 1) % fitur.zoom.length];
    await aturZoom(track, berikut).then(
      () => setZoom(berikut),
      () => undefined,
    );
  }

  const tombol =
    "min-h-11 min-w-11 rounded-lg bg-black/60 px-3 text-sm font-semibold text-white ring-1 ring-white/30 ring-inset";

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={wadahRef}
        data-testid="kamera"
        data-siap-ms={ukuran.siap}
        data-baca-ms={ukuran.baca}
        data-pembaca={ukuran.pembaca}
        className={`relative w-full overflow-hidden rounded-xl bg-black ${className}`}
      >
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          playsInline
          muted
          autoPlay
          aria-label="Pratinjau kamera"
        />
        {!galat && (
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg border-2 border-emerald-400 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]"
            style={{ width: `${BINGKAI.lebar * 100}%`, height: `${BINGKAI.tinggi * 100}%` }}
          />
        )}
        {!siap && !galat && (
          <p className="absolute inset-0 grid place-items-center text-sm text-white">
            Menyiapkan kamera…
          </p>
        )}
        {galat && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-zinc-900 p-4 text-center text-sm text-white">
            <p role="alert">{galat}</p>
            <button
              type="button"
              onClick={() => {
                setGalat(null);
                setPercobaan((n) => n + 1);
              }}
              className="min-h-11 shrink-0 rounded-lg bg-emerald-600 px-4 font-semibold"
            >
              Coba Lagi
            </button>
          </div>
        )}
        {siap && (
          <div className="absolute top-2 right-2 flex gap-2">
            {fitur.zoom.length > 0 && (
              <button type="button" onClick={() => void gantiZoom()} className={tombol}>
                {String(zoom).replace(".", ",")}×
              </button>
            )}
            {fitur.senter && (
              <button
                type="button"
                onClick={() => void gantiSenter()}
                aria-pressed={senter}
                className={tombol}
              >
                {senter ? "Senter mati" : "Senter"}
              </button>
            )}
            {adaKameraLain && (
              <button type="button" onClick={() => void gantiKamera()} className={tombol}>
                Ganti kamera
              </button>
            )}
          </div>
        )}
      </div>

      {ukur && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 px-3 py-2 font-mono text-xs text-white">
          <span>
            kamera siap {ukuran.siap ?? "–"} ms · waktu baca {ukuran.baca ?? "–"} ms · proses{" "}
            {ukuran.rata ?? "–"} ms · {ukuran.pembaca ?? "–"} · {ukuran.video ?? "–"}
          </span>
          <button
            type="button"
            onClick={() => {
              mulaiUkur.current = performance.now();
            }}
            className="min-h-11 shrink-0 rounded-lg bg-white/20 px-3"
          >
            Mulai ukur
          </button>
        </div>
      )}
    </div>
  );
}
