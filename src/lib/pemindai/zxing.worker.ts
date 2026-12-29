import { bacaGambar } from "./zxing";

export type PesanBaca = {
  id: number;
  rgba: ArrayBuffer;
  lebar: number;
  tinggi: number;
  teliti: boolean;
};
export type PesanHasil = { id: number; kode: string | null };

addEventListener("message", (e: MessageEvent<PesanBaca>) => {
  const { id, rgba, lebar, tinggi, teliti } = e.data;
  const kode = bacaGambar(new Uint8ClampedArray(rgba), lebar, tinggi, teliti);
  postMessage({ id, kode } satisfies PesanHasil);
});
