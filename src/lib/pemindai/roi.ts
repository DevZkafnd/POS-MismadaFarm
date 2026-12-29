/** Bagian tengah pratinjau yang dibaca, sama dengan bingkai panduan di layar. */
export const BINGKAI = { lebar: 0.8, tinggi: 0.6 } as const;

/** Lebar maksimum gambar yang dikirim ke pembaca; lebih besar hanya memperlambat. */
export const LEBAR_BACA_MAKS = 800;

export type Kotak = { x: number; y: number; lebar: number; tinggi: number };

/**
 * Hitung kotak pada bingkai kamera yang tepat berada di balik bingkai panduan.
 * Pratinjau memakai `object-cover`, jadi sebagian gambar kamera terpotong dan
 * harus ikut diperhitungkan.
 */
export function hitungArea(
  video: { lebar: number; tinggi: number },
  layar: { lebar: number; tinggi: number },
): Kotak {
  if (video.lebar <= 0 || video.tinggi <= 0 || layar.lebar <= 0 || layar.tinggi <= 0) {
    return { x: 0, y: 0, lebar: 0, tinggi: 0 };
  }
  const skala = Math.max(layar.lebar / video.lebar, layar.tinggi / video.tinggi);
  const lebar = Math.round((layar.lebar / skala) * BINGKAI.lebar);
  const tinggi = Math.round((layar.tinggi / skala) * BINGKAI.tinggi);
  return {
    x: Math.round((video.lebar - lebar) / 2),
    y: Math.round((video.tinggi - tinggi) / 2),
    lebar,
    tinggi,
  };
}
