/**
 * Pemeriksaan harga barang (D-05, D-06). Jasa boleh Rp 0 karena tarifnya bisa
 * disepakati saat transaksi dan tidak punya harga beli.
 */
export function galatHargaJual(tipe: string, hargaJual: number): string | null {
  return tipe === "barang" && !(hargaJual > 0) ? "Harga jual wajib diisi, tidak boleh Rp 0" : null;
}

export function galatHargaBeli(tipe: string, hargaBeli: number): string | null {
  return tipe === "barang" && !(hargaBeli > 0)
    ? "Harga beli wajib diisi, supaya laba bisa dihitung"
    : null;
}

/** Di bawah bagian ini dari harga jual, harga beli patut dicurigai salah ketik. */
const BATAS_WAJAR = 0.2;

/** Peringatan, bukan larangan: bisa saja memang benar. */
export function peringatanHarga(hargaJual: number, hargaBeli: number): string | null {
  if (!(hargaJual > 0) || !(hargaBeli > 0)) return null;
  if (hargaBeli > hargaJual) {
    return "Harga beli lebih besar dari harga jual, jadi rugi setiap terjual. Periksa lagi.";
  }
  if (hargaBeli < hargaJual * BATAS_WAJAR) {
    return "Harga beli jauh di bawah harga jual. Periksa lagi: mungkin salah ketik, atau harga per pcs dipakai untuk dus.";
  }
  return null;
}

/** Peringatan per barang di Penerimaan. Harga jual hanya bisa diubah Pemilik, jadi tidak menghalangi. */
export function peringatanPenerimaan(
  tipe: string,
  hargaJual: number,
  hargaBeli: number,
): string | null {
  if (tipe !== "barang") return null;
  if (!(hargaJual > 0)) {
    return "Harga jual barang ini masih Rp 0. Minta Pemilik mengisinya di Cek Stok & Barang sebelum dijual.";
  }
  return peringatanHarga(hargaJual, hargaBeli);
}
