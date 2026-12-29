"use client";

import KameraPemindai from "@/components/KameraPemindai";
import { umpanBalik } from "@/lib/pemindai/umpanBalik";

/**
 * Pemindai layar penuh untuk mengisi satu barcode (form barang, F02).
 * Ditutup pemanggil lewat `onHasil`. Layar Jual memakai `KameraPemindai` langsung.
 */
export default function PemindaiBarcode({
  onHasil,
  onTutup,
}: {
  onHasil: (kode: string) => void;
  onTutup: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Pindai Barcode</h2>
          <button
            type="button"
            onClick={onTutup}
            className="min-h-11 rounded-lg border border-white/30 bg-white/20 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/30"
          >
            Tutup
          </button>
        </div>
        <KameraPemindai
          aktif
          className="h-72"
          onHasil={(kode) => {
            umpanBalik("berhasil");
            onHasil(kode);
          }}
        />
        <p className="text-center text-sm text-white/90">Arahkan barcode ke dalam kotak.</p>
      </div>
    </div>
  );
}
