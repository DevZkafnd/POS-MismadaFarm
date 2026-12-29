"use client";

import { useEffect } from "react";
import Ikon from "@/components/Ikon";

/** Galat tak terduga pada satu layar: menu tetap ada, dan layar bisa dicoba lagi. */
export default function GalatLayar({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"
    >
      <h1 className="flex items-center gap-2 text-lg font-bold">
        <Ikon nama="peringatan" className="h-5 w-5" />
        Layar ini gagal dibuka
      </h1>
      <p className="text-sm">
        Data yang sudah tersimpan tetap aman. Tekan Coba Lagi, atau pilih menu lain.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="min-h-11 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white"
      >
        Coba Lagi
      </button>
    </div>
  );
}
