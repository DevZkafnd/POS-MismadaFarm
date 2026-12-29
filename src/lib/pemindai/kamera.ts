/** Membuka kamera belakang utama dan mengatur fokus/senter/zoom. */

const KUNCI_KAMERA = "mismada_kamera";

type InfoKamera = { deviceId: string; label: string; kind: string };

const POLA_BELAKANG = /back|rear|environment|belakang/i;
/** Lensa yang sering tidak bisa fokus dekat. */
const POLA_BUKAN_UTAMA = /ultra|wide|macro|makro|tele|depth/i;

export function kameraBelakang<T extends InfoKamera>(daftar: T[]): T[] {
  return daftar.filter((d) => d.kind === "videoinput" && POLA_BELAKANG.test(d.label));
}

/**
 * Pilih kamera belakang utama. Di Chrome Android labelnya "camera2 0, facing
 * back"; lensa utama bernomor paling kecil. Null bila label tidak bisa dikenali.
 */
export function pilihKameraUtama<T extends InfoKamera>(daftar: T[]): T | null {
  const nomor = (d: T) => Number(/\d+(?=,)/.exec(d.label)?.[0] ?? 0);
  const [utama] = kameraBelakang(daftar)
    .filter((d) => !POLA_BUKAN_UTAMA.test(d.label))
    .sort((a, b) => nomor(a) - nomor(b));
  return utama ?? null;
}

/** Kamera berikutnya untuk tombol ganti kamera; kamera belakang didahulukan. */
export function kameraBerikutnya<T extends InfoKamera>(daftar: T[], sekarang?: string): T | null {
  const video = daftar.filter((d) => d.kind === "videoinput");
  const belakang = kameraBelakang(video);
  const pilihan = belakang.length > 1 ? belakang : video;
  if (pilihan.length < 2) return null;
  const i = pilihan.findIndex((d) => d.deviceId === sekarang);
  return pilihan[(i + 1) % pilihan.length];
}

export function kameraTersimpan(): string | null {
  try {
    return localStorage.getItem(KUNCI_KAMERA);
  } catch {
    return null;
  }
}

export function simpanKamera(id: string): void {
  try {
    localStorage.setItem(KUNCI_KAMERA, id);
  } catch {
    // Penyimpanan diblokir: kamera dipilih ulang pada pembukaan berikutnya.
  }
}

function minta(sumber: MediaTrackConstraints): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      ...sumber,
      // 720p cukup untuk EAN-13; 1080p/4K memperlambat pembacaan di HP lemah.
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
    },
  });
}

/**
 * Buka kamera: pilihan tersimpan dulu, lalu kamera belakang. Pada pemakaian
 * pertama, pindah ke lensa utama bila HP memberi lensa lain.
 */
export async function bukaKamera(): Promise<MediaStream> {
  const tersimpan = kameraTersimpan();
  if (tersimpan) {
    try {
      return await minta({ deviceId: { exact: tersimpan } });
    } catch (galat) {
      const nama = (galat as { name?: string }).name;
      if (nama !== "OverconstrainedError" && nama !== "NotFoundError") throw galat;
    }
  }

  const stream = await minta({ facingMode: { ideal: "environment" } });
  const [track] = stream.getVideoTracks();
  const daftar = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  const utama = pilihKameraUtama(daftar);
  const idSekarang = track.getSettings().deviceId;
  if (!utama || utama.deviceId === idSekarang) {
    if (utama) simpanKamera(utama.deviceId);
    return stream;
  }

  // Android tidak bisa membuka dua kamera sekaligus.
  track.stop();
  try {
    const pengganti = await minta({ deviceId: { exact: utama.deviceId } });
    simpanKamera(utama.deviceId);
    return pengganti;
  } catch {
    return minta({ facingMode: { ideal: "environment" } });
  }
}

/** Kemampuan kamera di luar tipe bawaan TypeScript. */
type KemampuanKamera = {
  focusMode?: string[];
  torch?: boolean;
  zoom?: { min: number; max: number };
};

export type FiturKamera = { senter: boolean; zoom: number[] };

function atur(track: MediaStreamTrack, nilai: Record<string, unknown>): Promise<void> {
  return track.applyConstraints({ advanced: [nilai as MediaTrackConstraintSet] });
}

export function pilihanZoom(zoom?: { min: number; max: number }): number[] {
  if (!zoom) return [];
  const pilihan = [1, 1.5, 2].filter((z) => z >= zoom.min && z <= zoom.max);
  return pilihan.length > 1 ? pilihan : [];
}

/** Nyalakan fokus terus-menerus bila didukung, dan laporkan fitur yang ada. */
export async function siapkanTrack(track: MediaStreamTrack): Promise<FiturKamera> {
  const bisa = (track.getCapabilities?.() ?? {}) as KemampuanKamera;
  if (bisa.focusMode?.includes("continuous")) {
    await atur(track, { focusMode: "continuous" }).catch(() => undefined);
  }
  return { senter: bisa.torch === true, zoom: pilihanZoom(bisa.zoom) };
}

export const aturSenter = (track: MediaStreamTrack, nyala: boolean) =>
  atur(track, { torch: nyala });
export const aturZoom = (track: MediaStreamTrack, zoom: number) => atur(track, { zoom });

/** Pesan galat kamera yang selalu menunjuk jalur manual. */
export function pesanGalatKamera(galat: unknown): string {
  const manual = "Sementara itu, ketik barcode atau pakai tab Favorit.";
  switch ((galat as { name?: string } | null)?.name) {
    case "NotAllowedError":
      return `Izin kamera ditolak. Ketuk ikon gembok di sebelah alamat, izinkan Kamera, lalu tekan Coba Lagi. ${manual}`;
    case "NotFoundError":
      return `Kamera tidak ditemukan di HP ini. ${manual}`;
    case "NotReadableError":
      return `Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu tekan Coba Lagi. ${manual}`;
    case "TidakAmanError":
      return `Kamera hanya bisa dipakai lewat alamat https. ${manual}`;
    default:
      return `Kamera tidak bisa dibuka. ${manual}`;
  }
}
