import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  HybridBinarizer,
  MultiFormatReader,
  RGBLuminanceSource,
} from "@zxing/library";
import type { FormatBarcode } from "./format";
import { FORMAT_BARCODE } from "./format";

const FORMAT_ZXING: Record<FormatBarcode, BarcodeFormat> = {
  ean_13: BarcodeFormat.EAN_13,
  ean_8: BarcodeFormat.EAN_8,
  upc_a: BarcodeFormat.UPC_A,
  upc_e: BarcodeFormat.UPC_E,
  code_128: BarcodeFormat.CODE_128,
  qr_code: BarcodeFormat.QR_CODE,
};

export const FORMAT_CADANGAN = FORMAT_BARCODE.map((f) => FORMAT_ZXING[f]);

function pembaca(teliti: boolean): MultiFormatReader {
  const petunjuk = new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, FORMAT_CADANGAN],
  ]);
  if (teliti) petunjuk.set(DecodeHintType.TRY_HARDER, true);
  const r = new MultiFormatReader();
  r.setHints(petunjuk);
  return r;
}

const cepat = pembaca(false);
const teliti = pembaca(true);

/** Baca satu gambar RGBA. `lebihTeliti` lambat; dipakai sesekali saja. */
export function bacaGambar(
  rgba: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  lebihTeliti: boolean,
): string | null {
  const abu = new Uint8ClampedArray(lebar * tinggi);
  for (let i = 0, j = 0; i < abu.length; i++, j += 4) {
    abu[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
  }
  const gambar = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(abu, lebar, tinggi)));
  try {
    return (lebihTeliti ? teliti : cepat).decodeWithState(gambar).getText().trim() || null;
  } catch {
    // ZXing melempar galat bila tidak ada barcode di gambar.
    return null;
  }
}
