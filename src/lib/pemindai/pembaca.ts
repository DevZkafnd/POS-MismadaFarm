import { pendeteksiBawaanLayak, pilihFormat } from "./format";
import type { PesanBaca, PesanHasil } from "./zxing.worker";

/** Membaca barcode dari kanvas; null bila tidak ada barcode. */
export type Pembaca = {
  nama: "bawaan HP" | "ZXing (worker)" | "ZXing";
  baca: (kanvas: HTMLCanvasElement) => Promise<string | null>;
};

type PendeteksiBarcode = {
  detect: (sumber: CanvasImageSource) => Promise<{ rawValue: string }[]>;
};

type KonstruktorPendeteksi = {
  new (opsi: { formats: string[] }): PendeteksiBarcode;
  getSupportedFormats?: () => Promise<string[]>;
};

/** Galat beruntun sebelum pendeteksi bawaan dianggap rusak. */
const BATAS_GALAT_BAWAAN = 5;
/** Tiap sekian bingkai kosong, ZXing mencoba mode teliti sekali. */
const SELANG_TELITI = 4;

async function buatPembacaBawaan(): Promise<Pembaca | null> {
  const Konstruktor = (globalThis as { BarcodeDetector?: KonstruktorPendeteksi }).BarcodeDetector;
  if (!Konstruktor?.getSupportedFormats) return null;
  try {
    const tersedia = await Konstruktor.getSupportedFormats();
    if (!pendeteksiBawaanLayak(tersedia)) return null;
    const pendeteksi = new Konstruktor({ formats: pilihFormat(tersedia) });
    return {
      nama: "bawaan HP",
      baca: async (kanvas) => {
        const hasil = await pendeteksi.detect(kanvas);
        return hasil.find((h) => h.rawValue.trim())?.rawValue.trim() ?? null;
      },
    };
  } catch {
    return null;
  }
}

function ambilPiksel(kanvas: HTMLCanvasElement): ImageData {
  const ctx = kanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Kanvas tidak tersedia");
  return ctx.getImageData(0, 0, kanvas.width, kanvas.height);
}

function buatPembacaWorker(): Pembaca {
  const worker = new Worker(new URL("./zxing.worker.ts", import.meta.url), { type: "module" });
  const menunggu = new Map<number, { ok: (k: string | null) => void; gagal: (e: Error) => void }>();
  let nomor = 0;

  worker.addEventListener("message", (e: MessageEvent<PesanHasil>) => {
    menunggu.get(e.data.id)?.ok(e.data.kode);
    menunggu.delete(e.data.id);
  });
  worker.addEventListener("error", () => {
    for (const m of menunggu.values()) m.gagal(new Error("Worker pemindai gagal"));
    menunggu.clear();
  });

  return {
    nama: "ZXing (worker)",
    baca: (kanvas) =>
      new Promise((ok, gagal) => {
        const piksel = ambilPiksel(kanvas);
        const id = nomor++;
        menunggu.set(id, { ok, gagal });
        const pesan: PesanBaca = {
          id,
          rgba: piksel.data.buffer as ArrayBuffer,
          lebar: piksel.width,
          tinggi: piksel.height,
          teliti: id % SELANG_TELITI === SELANG_TELITI - 1,
        };
        worker.postMessage(pesan, [pesan.rgba]);
      }),
  };
}

async function buatPembacaUtas(): Promise<Pembaca> {
  const { bacaGambar } = await import("./zxing");
  let nomor = 0;
  return {
    nama: "ZXing",
    baca: async (kanvas) => {
      const piksel = ambilPiksel(kanvas);
      const teliti = nomor++ % SELANG_TELITI === SELANG_TELITI - 1;
      return bacaGambar(piksel.data, piksel.width, piksel.height, teliti);
    },
  };
}

async function buatPembacaZxing(): Promise<Pembaca> {
  try {
    return buatPembacaWorker();
  } catch {
    return buatPembacaUtas();
  }
}

let bersama: Promise<Pembaca> | null = null;

/** Pembaca dipakai bersama supaya membuka pemindai lagi tidak mengulang persiapan. */
export function siapkanPembaca(): Promise<Pembaca> {
  bersama ??= (async () => (await buatPembacaBawaan()) ?? (await buatPembacaZxing()))();
  return bersama;
}

/** Setelah galat beruntun, ganti ke cadangan berikutnya. */
export async function gantiBilaRusak(pembaca: Pembaca, galatBeruntun: number): Promise<Pembaca> {
  if (pembaca.nama === "ZXing" || galatBeruntun < BATAS_GALAT_BAWAAN) return pembaca;
  bersama = pembaca.nama === "bawaan HP" ? buatPembacaZxing() : buatPembacaUtas();
  return bersama;
}
