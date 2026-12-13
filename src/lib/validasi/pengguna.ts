import { z } from "zod";
import { PERAN, type NamaPeran } from "@/lib/auth/peran";

/**
 * Validasi muatan kelola pengguna (UC17). PIN wajib 6 angka dan selalu
 * disimpan sebagai hash (NFR-03) — nilai asli tidak pernah disimpan.
 */

export const PERAN_VALID: [NamaPeran, ...NamaPeran[]] = [
  PERAN.PEMILIK,
  PERAN.KASIR,
  PERAN.PENERUS_USAHA,
];

const pin = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "PIN harus 6 angka");

export const skemaPenggunaBaru = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi").max(120, "Nama terlalu panjang"),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .max(60, "Username terlalu panjang")
    .regex(/^[a-z0-9_.-]+$/i, "Username hanya huruf, angka, titik, garis bawah, dan tanda hubung"),
  pin,
  peran: z.enum(PERAN_VALID),
});

export type MasukanPenggunaBaru = z.infer<typeof skemaPenggunaBaru>;

export const skemaUbahPengguna = z
  .object({
    aktif: z.boolean().optional(),
    peran: z.enum(PERAN_VALID).optional(),
    pin: pin.optional(),
  })
  .refine((v) => v.aktif !== undefined || v.peran !== undefined || v.pin !== undefined, {
    message: "Tidak ada perubahan yang dikirim.",
  });

export type MasukanUbahPengguna = z.infer<typeof skemaUbahPengguna>;
