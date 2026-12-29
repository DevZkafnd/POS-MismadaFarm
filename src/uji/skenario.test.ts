import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db";
import type { Sesi } from "@/lib/auth/session";
import type { NamaPeran } from "@/lib/auth/peran";
import { tanggalJakarta } from "@/lib/waktu";
import { isiAkun, konteks, permintaan, satu, siapkanBasis, type BasisUji } from "./alat";

/** Skenario U-15 s.d. U-31: Route Handler asli + PostgreSQL sungguhan. */
const uji = vi.hoisted(() => ({ db: null as Db | null, sesi: null as Sesi | null }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/db", () => ({ getDb: () => uji.db }));
vi.mock("@/lib/auth/session", () => ({ getSesi: async () => uji.sesi }));

import * as rBarang from "@/app/api/barang/route";
import * as rBarangId from "@/app/api/barang/[id]/route";
import * as rHarga from "@/app/api/barang/[id]/harga/route";
import * as rBelanja from "@/app/api/belanja/route";
import * as rHutang from "@/app/api/hutang/route";
import * as rKasbon from "@/app/api/kasbon/route";
import * as rLaporan from "@/app/api/laporan/route";
import * as rNotifikasi from "@/app/api/notifikasi/route";
import * as rOpname from "@/app/api/opname/route";
import * as rSetujui from "@/app/api/opname/[id]/setujui/route";
import * as rPelanggan from "@/app/api/pelanggan/route";
import * as rPemasok from "@/app/api/pemasok/route";
import * as rPenerimaan from "@/app/api/penerimaan/route";
import * as rPengeluaran from "@/app/api/pengeluaran/route";
import * as rPenjualan from "@/app/api/penjualan/route";
import * as rRekap from "@/app/api/rekap/route";
import * as rRetur from "@/app/api/retur/route";
import * as rTitip from "@/app/api/titip/route";
import * as rBatal from "@/app/api/transaksi/[id]/batal/route";

let basis: BasisUji;
let akun: Record<NamaPeran, Sesi>;
let db: Db;
let nomor = 0;
beforeAll(async () => {
  basis = await siapkanBasis();
  db = uji.db = basis.db;
  akun = await isiAkun(db);
}, 60_000);
afterAll(() => basis?.tutup());

const sebagai = (p: NamaPeran) => void (uji.sesi = akun[p]);
beforeEach(() => sebagai("pemilik"));

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- balasan JSON bebas bentuk
type Balasan = { status: number; isi: any };
async function baca(res: Promise<Response>): Promise<Balasan> {
  const r = await res;
  return { status: r.status, isi: await r.json() };
}

const hariIni = tanggalJakarta();
const plusHari = (n: number) =>
  new Date(Date.parse(`${hariIni}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

async function barangBaru(tambahan: Record<string, unknown> = {}): Promise<number> {
  const { status, isi } = await baca(
    rBarang.POST(
      permintaan("/api/barang", {
        namaBarang: `Barang ${++nomor}`,
        idLini: 1,
        tipe: "barang",
        satuan: "pcs",
        hargaJualAktif: 5000,
        hargaBeliTerakhir: 3000,
        ...tambahan,
      }),
    ),
  );
  expect(status, JSON.stringify(isi)).toBe(201);
  return isi.barang.idBarang;
}

const stok = async (id: number) =>
  Number(
    (await satu<{ s: string }>(db, sql`SELECT stok_total s FROM v_stok_barang WHERE id_barang = ${id}`)).s,
  );

async function pemasokBaru(): Promise<number> {
  return (await baca(rPemasok.POST(permintaan("/api/pemasok", { nama: `Pemasok ${++nomor}` })))).isi
    .pemasok.idPemasok;
}

const terima = (idPemasok: number, idBarang: number, jumlah: number, lain: object = {}) =>
  baca(
    rPenerimaan.POST(
      permintaan("/api/penerimaan", {
        idPemasok,
        jenis: "tunai",
        items: [{ idBarang, jumlah, hargaBeli: 3000 }],
        ...lain,
      }),
    ),
  );

async function jual(idBarang: number, jumlah: number, lain: object = {}) {
  const sebelumnya = uji.sesi;
  sebagai("kasir");
  const idTransaksi = crypto.randomUUID();
  const hasil = await baca(
    rPenjualan.POST(
      permintaan("/api/penjualan", {
        idTransaksi,
        metode: "tunai",
        items: [{ idBarang, namaItem: "Uji", jumlah, hargaSatuan: 5000, jalurInput: "scan" }],
        ...lain,
      }),
    ),
  );
  uji.sesi = sebelumnya;
  expect(hasil.status, JSON.stringify(hasil.isi)).toBe(200);
  return idTransaksi;
}

async function kasbonBaru(total: number, jatuhTempo = plusHari(7)): Promise<number> {
  sebagai("pemilik");
  const id = await barangBaru({ stokAwal: 100 });
  sebagai("kasir");
  const { isi } = await baca(rPelanggan.POST(permintaan("/api/pelanggan", { nama: `Plg ${++nomor}` })));
  const trx = await jual(id, total / 5000, {
    metode: "kasbon",
    idPelanggan: isi.pelanggan.idPelanggan,
    jatuhTempo,
  });
  const p = await satu<{ id: number }>(db, sql`SELECT id_piutang id FROM piutang WHERE id_transaksi = ${trx}`);
  return Number(p.id);
}
const bayarKasbon = (idPiutang: number, jumlah: number) =>
  baca(rKasbon.POST(permintaan("/api/kasbon", { idPiutang, jumlah })));

async function hitungFisik(idBarang: number, stokFisik: number, alasan: string | null = "hitung ulang") {
  return baca(rOpname.POST(permintaan("/api/opname", { items: [{ idBarang, stokFisik, alasan }] })));
}
const setujui = (id: number) => baca(rSetujui.POST(permintaan("/", {}), konteks(id)));

describe("Stok (K-02)", () => {
  it("U-15 barang baru dengan stok awal 12 menghasilkan stok 12", async () => {
    const id = await barangBaru({ stokAwal: 12, tglKedaluwarsa: plusHari(90) });
    expect(await stok(id)).toBe(12);

    const batch = await satu<{ n: string; exp: string; milik: string }>(
      db,
      sql`SELECT count(*) n, min(tgl_kedaluwarsa)::text exp, min(status_milik) milik FROM stok_batch WHERE id_barang = ${id}`,
    );
    expect(batch).toMatchObject({ exp: plusHari(90), milik: "sendiri" });
    expect(Number(batch.n)).toBe(1);

    const log = await satu<{ detail: string }>(
      db,
      sql`SELECT detail FROM log_aktivitas WHERE aksi = 'tambah_barang' AND objek = ${`barang#${id}`}`,
    );
    expect(log.detail).toContain("stok awal 12 pcs; harga beli 3000");
    const riwayat = await satu<{ n: string }>(db, sql`SELECT count(*) n FROM riwayat_harga WHERE id_barang = ${id}`);
    expect(Number(riwayat.n)).toBe(1);

    const daftar = await baca(rBarang.GET(permintaan(`/api/barang?q=Barang ${nomor}`)));
    expect(daftar.isi.barang.find((b: { idBarang: number }) => b.idBarang === id).stokTotal).toBe(12);
  });

  it("U-16 stok 12, terima 5 = 17, jual 3 = 14, opname 10 berlaku setelah disetujui", async () => {
    const id = await barangBaru({ stokAwal: 12 });
    sebagai("kasir");
    expect((await terima(await pemasokBaru(), id, 5)).status).toBe(200);
    expect(await stok(id)).toBe(17);
    await jual(id, 3);
    expect(await stok(id)).toBe(14);

    sebagai("pemilik");
    const { isi } = await hitungFisik(id, 10);
    expect(isi.status).toBe("menunggu");
    expect(await stok(id)).toBe(14);
    expect((await setujui(isi.idOpname)).status).toBe(200);
    expect(await stok(id)).toBe(10);
  });

  it("U-17 jasa tidak memakai stok (BR-11)", async () => {
    const tolak = await baca(
      rBarang.POST(
        permintaan("/api/barang", {
          namaBarang: "Sewa", idLini: 4, tipe: "jasa", satuan: "jam", hargaJualAktif: 1, stokAwal: 2,
        }),
      ),
    );
    expect(tolak.status).toBe(400);
    expect(tolak.isi.pesan).toContain("Jasa tidak memakai stok");

    const id = await barangBaru({ tipe: "jasa", satuan: "jam" });
    await jual(id, 2);
    const n = await satu<{ n: string }>(db, sql`SELECT count(*) n FROM stok_batch WHERE id_barang = ${id}`);
    expect(Number(n.n)).toBe(0);
  });

  it("U-18 ubah barang: barcode tersimpan, barcode ganda dan isian stok ditolak", async () => {
    const id = await barangBaru({ stokAwal: 4 });
    await barangBaru({ kodeBarcode: "0899100200300", namaBarang: "Kopi Uji" });
    const ubah = (lain: object) =>
      baca(
        rBarangId.PATCH(
          permintaan("/", { namaBarang: "Teh Uji", idLini: 1, satuan: "pcs", ...lain }, "PATCH"),
          konteks(id),
        ),
      );
    expect((await ubah({ kodeBarcode: "0899100200301" })).status).toBe(200);
    const b = await satu<{ kode: string }>(db, sql`SELECT kode_barcode kode FROM barang WHERE id_barang = ${id}`);
    expect(b.kode).toBe("0899100200301");
    // Menyimpan ulang barcode miliknya sendiri bukan duplikat.
    expect((await ubah({ kodeBarcode: "0899100200301" })).status).toBe(200);

    const ganda = await ubah({ kodeBarcode: "0899100200300" });
    expect(ganda.status).toBe(409);
    expect(ganda.isi.pesan).toContain("Kopi Uji");
    expect((await ubah({ stokTotal: 99 })).status).toBe(400);
    expect(await stok(id)).toBe(4);
  });

  it("U-19 indeks pindai memuat semua barang berbarcode; kode asing tidak membuat barang", async () => {
    await barangBaru({ kodeBarcode: "8990000000011" });
    const hitung = async () =>
      Number((await satu<{ n: string }>(db, sql`SELECT count(*) n FROM barang`)).n);
    const awal = await hitung();
    sebagai("kasir");
    const { isi } = await baca(rBarang.GET(permintaan("/api/barang?berbarcode=1")));
    const kode = isi.barang.map((b: { kodeBarcode: string }) => b.kodeBarcode);
    expect(kode).toContain("8990000000011");
    expect(kode).not.toContain(null);
    expect(isi.barang.every((b: { hargaBeliTerakhir: null }) => b.hargaBeliTerakhir === null)).toBe(true);

    const asing = await baca(rBarang.GET(permintaan("/api/barang?q=1112223334445")));
    expect(asing.isi.barang).toEqual([]);
    expect(await hitung()).toBe(awal);
  });
});

describe("Penerimaan (T-1, T-5)", () => {
  it("U-20 kasir mencatat tunai, kredit (hutang terbentuk), dan titipan", async () => {
    const id = await barangBaru();
    sebagai("kasir");
    const p = await pemasokBaru();
    expect((await terima(p, id, 2)).status).toBe(200);

    const kredit = await terima(p, id, 4, { jenis: "kredit", jatuhTempo: plusHari(14) });
    const hutang = await satu(
      db,
      sql`SELECT saldo::int saldo, status, jatuh_tempo::text jt FROM hutang_pemasok WHERE id_penerimaan = ${kredit.isi.idPenerimaan}`,
    );
    expect(hutang).toEqual({ saldo: 12000, status: "belum", jt: plusHari(14) });

    await terima(p, id, 6, { jenis: "titipan" });
    const titipan = await satu<{ s: string }>(
      db,
      sql`SELECT sum(jumlah_sisa) s FROM stok_batch WHERE id_barang = ${id} AND status_milik = 'titipan'`,
    );
    expect(Number(titipan.s)).toBe(6);
    expect(await stok(id)).toBe(12);
  });

  it("U-21 harga beli baru menambah riwayat, harga lama tidak tertimpa (BR-01)", async () => {
    const id = await barangBaru();
    const p = await pemasokBaru();
    await terima(p, id, 1, { items: [{ idBarang: id, jumlah: 1, hargaBeli: 3500 }] });
    await terima(p, id, 1, { items: [{ idBarang: id, jumlah: 1, hargaBeli: 3500 }] });
    await rHarga.PATCH(permintaan("/", { hargaJual: 6000, hargaBeli: 3500 }, "PATCH"), konteks(id));
    const r = await satu(
      db,
      sql`SELECT string_agg(harga_jual || '/' || harga_beli, ' ' ORDER BY id_riwayat) r FROM riwayat_harga WHERE id_barang = ${id}`,
    );
    expect(r).toEqual({ r: "5000/3000 5000/3500 6000/3500" });
    await expect(db.execute(sql`UPDATE riwayat_harga SET harga_jual = 1`)).rejects.toThrow();
  });
});

describe("Kasbon, opname, notifikasi", () => {
  it("U-22 kasbon: belum, sebagian, lunas; pelunasan masuk kas hari ini (BR-05, BR-09)", async () => {
    const id = await kasbonBaru(10_000);
    const status = async () =>
      (await satu<{ s: string }>(db, sql`SELECT status s FROM piutang WHERE id_piutang = ${id}`)).s;
    const kas = async () =>
      (await baca(rRekap.GET(permintaan("/api/rekap")))).isi.komponen.pelunasanPiutang;
    const awal = await kas();

    expect(await status()).toBe("belum");
    expect((await bayarKasbon(id, 4000)).isi).toMatchObject({ saldo: 6000, status: "sebagian" });
    expect((await bayarKasbon(id, 6001)).status).toBe(400);
    expect((await bayarKasbon(id, 6000)).isi).toMatchObject({ saldo: 0, status: "lunas" });
    expect(await status()).toBe("lunas");
    expect((await bayarKasbon(id, 1)).status).toBe(400);
    expect((await kas()) - awal).toBe(10_000);
  });

  it("U-23 dua pembayaran bersamaan hanya tercatat sekali (NFR-02)", async () => {
    const id = await kasbonBaru(10_000);
    const hasil = await Promise.all([bayarKasbon(id, 10_000), bayarKasbon(id, 10_000)]);
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 400]);
    const t = await satu<{ t: string }>(
      db,
      sql`SELECT sum(jumlah) t FROM pelunasan_piutang WHERE id_piutang = ${id}`,
    );
    expect(Number(t.t)).toBe(10_000);
  });

  it("U-24 opname: alasan selisih wajib, disetujui hanya sekali (BR-08)", async () => {
    const id = await barangBaru();
    const tanpa = await hitungFisik(id, 12, null);
    expect(tanpa.status).toBe(400);
    expect(tanpa.isi.pesan).toContain("Alasan wajib diisi");

    const { isi } = await hitungFisik(id, 12, "stok awal belum tercatat");
    const hasil = await Promise.all([setujui(isi.idOpname), setujui(isi.idOpname)]);
    expect(hasil.map((h) => h.status).sort()).toEqual([200, 400]);
    expect(await stok(id)).toBe(12);
  });

  it("U-25 notifikasi stok menipis, hampir kedaluwarsa, dan kasbon jatuh tempo (BR-04)", async () => {
    const tepat = await barangBaru({ stokAwal: 5, stokMinimum: 5 });
    const aman = await barangBaru({ stokAwal: 6, stokMinimum: 5 });
    const basi = await barangBaru({ stokAwal: 1, tglKedaluwarsa: plusHari(3) });
    const segar = await barangBaru({ stokAwal: 1, tglKedaluwarsa: plusHari(4) });
    const tempo = await kasbonBaru(5000, plusHari(1));
    const lama = await kasbonBaru(5000, plusHari(30));
    const { isi } = await baca(rNotifikasi.GET());
    const id = (d: Record<string, number>[], k: string) => d.map((x) => x[k]);
    expect(id(isi.stokRendah, "idBarang")).toContain(tepat);
    expect(id(isi.stokRendah, "idBarang")).not.toContain(aman);
    expect(id(isi.hampirKedaluwarsa, "idBarang")).toContain(basi);
    expect(id(isi.hampirKedaluwarsa, "idBarang")).not.toContain(segar);
    expect(id(isi.kasbonJatuhTempo, "idPiutang")).toContain(tempo);
    expect(id(isi.kasbonJatuhTempo, "idPiutang")).not.toContain(lama);
  });
});

describe("Retur, titip jual, belanja, pembatalan", () => {
  it("U-26 retur dinilai dari harga transaksi asal / harga beli (BR-06)", async () => {
    const id = await barangBaru({ stokAwal: 10 });
    const trx = await jual(id, 4);
    const d = await satu<{ id: number }>(db, sql`SELECT id_detail id FROM detail_penjualan WHERE id_transaksi = ${trx}`);
    // Harga master naik setelah penjualan; retur tetap memakai harga asal.
    await rHarga.PATCH(permintaan("/", { hargaJual: 9000, hargaBeli: 3000 }, "PATCH"), konteks(id));
    const retur = (isi: object) =>
      baca(rRetur.POST(permintaan("/api/retur", { idBarang: id, alasan: "rusak", ...isi })));

    const plg = await retur({ jenis: "pelanggan", jumlah: 1, idDetailPenjualan: Number(d.id) });
    expect(plg.isi.nilai).toBe(5000);
    expect(await stok(id)).toBe(7);
    const pms = await retur({ jenis: "pemasok", jumlah: 2 });
    expect(pms.isi.nilai).toBe(6000);
    expect(await stok(id)).toBe(5);

    sebagai("kasir");
    expect((await retur({ jenis: "pemasok", jumlah: 1 })).status).toBe(403);
  });

  it("U-27 titip jual: kewajiban naik saat laku, turun saat dibayar (BR-07)", async () => {
    const id = await barangBaru();
    await terima(await pemasokBaru(), id, 10, { jenis: "titipan" });
    const baris = async () =>
      (await baca(rTitip.GET())).isi.titip.find((t: { namaBarang: string }) => t.namaBarang === nama);
    const { nama } = await satu<{ nama: string }>(db, sql`SELECT nama_barang nama FROM barang WHERE id_barang = ${id}`);
    expect(await baris()).toMatchObject({ jumlahLaku: 0, sisaKewajiban: 0 });
    await jual(id, 4);
    expect(await baris()).toMatchObject({ jumlahLaku: 4, kewajiban: 12_000, sisaKewajiban: 12_000 });

    const h = await satu<{ id: number }>(
      db,
      sql`SELECT h.id_hutang id FROM hutang_pemasok h JOIN titip_jual t USING (id_titip) WHERE t.id_barang = ${id}`,
    );
    await rHutang.POST(permintaan("/api/hutang", { idHutang: Number(h.id), jumlah: 5000 }));
    expect(await baris()).toMatchObject({ dibayar: 5000, sisaKewajiban: 7000 });
  });

  it("U-28 daftar belanja berisi barang di bawah stok minimum (FR-19)", async () => {
    const kurang = await barangBaru({ stokAwal: 2, stokMinimum: 5 });
    const cukup = await barangBaru({ stokAwal: 9, stokMinimum: 5 });
    const { isi } = await baca(rBelanja.GET());
    const cari = (id: number) => isi.belanja.find((b: { idBarang: number }) => b.idBarang === id);
    expect(cari(kurang)).toMatchObject({ stokTotal: 2, kekurangan: 3 });
    expect(cari(cukup)).toBeUndefined();
  });

  it("U-29 pembatalan wajib alasan, stok kembali, baris tidak bisa dihapus (BR-13)", async () => {
    const id = await barangBaru({ stokAwal: 5 });
    const trx = await jual(id, 2);
    const batal = (alasan: string) => baca(rBatal.POST(permintaan("/", { alasan }), konteks(trx)));
    expect((await batal(" ")).status).toBe(400);
    expect((await batal("salah input")).status).toBe(200);
    expect(await stok(id)).toBe(5);
    await expect(
      db.execute(sql`DELETE FROM transaksi_penjualan WHERE id_transaksi = ${trx}`),
    ).rejects.toThrow();
  });
});

describe("Kas dan laba (basis terpisah agar angkanya pasti)", () => {
  let lain: BasisUji;
  beforeAll(async () => {
    lain = await siapkanBasis();
    db = uji.db = lain.db;
    akun = await isiAkun(db);
  }, 60_000);
  afterAll(() => lain?.tutup());

  it("U-30 pengeluaran per lini dan laba-rugi (FR-12, FR-14, BR-10)", async () => {
    const id = await barangBaru({ stokAwal: 100 });
    await jual(id, 10); // omzet 50.000, laba kotor (5.000 − 3.000) × 10
    const dibatalkan = await jual(id, 1);
    await rBatal.POST(permintaan("/", { alasan: "uji" }), konteks(dibatalkan));
    // Harga beli master berubah: laba tetap memakai harga saat transaksi.
    await rHarga.PATCH(permintaan("/", { hargaJual: 5000, hargaBeli: 4900 }, "PATCH"), konteks(id));

    sebagai("kasir");
    const keluar = (idLini: number, jumlah: number) =>
      baca(rPengeluaran.POST(permintaan("/api/pengeluaran", { idLini, kategori: "Listrik", jumlah })));
    expect((await keluar(1, 6000)).status).toBe(201);
    expect((await keluar(3, 1000)).status).toBe(201);
    expect((await keluar(1, 0)).status).toBe(400);

    sebagai("pemilik");
    const { isi } = await baca(rLaporan.GET(permintaan(`/api/laporan?dari=${hariIni}&sampai=${hariIni}`)));
    expect(isi.konsolidasi).toEqual({ omzet: 50_000, labaKotor: 20_000, pengeluaran: 7000, labaBersih: 13_000 });
    const lini = (n: number) => isi.perLini.find((l: { idLini: number }) => l.idLini === n);
    expect(lini(1)).toMatchObject({ labaKotor: 20_000, pengeluaran: 6000, labaRugi: 14_000 });
    expect(lini(3)).toMatchObject({ labaKotor: 0, pengeluaran: 1000, labaRugi: -1000 });
  });

  it("U-31 rekap: rumus kas lengkap, selisih wajib keterangan, terkunci permanen (BR-09)", async () => {
    // Dari U-30: penjualan tunai 50.000, pengeluaran 7.000.
    const piutang = await kasbonBaru(20_000);
    await bayarKasbon(piutang, 8000);
    sebagai("pemilik");
    const p = await pemasokBaru();
    const id = await barangBaru();
    await terima(p, id, 2); // tunai 6.000
    const kredit = await terima(p, id, 3, { jenis: "kredit" }); // 9.000, belum keluar kas
    const h = await satu<{ id: number }>(
      db,
      sql`SELECT id_hutang id FROM hutang_pemasok WHERE id_penerimaan = ${kredit.isi.idPenerimaan}`,
    );
    await rHutang.POST(permintaan("/api/hutang", { idHutang: Number(h.id), jumlah: 4000 }));

    sebagai("kasir");
    const { isi } = await baca(rRekap.GET(permintaan("/api/rekap")));
    expect(isi.komponen).toEqual({
      penjualanTunai: 50_000,
      pelunasanPiutang: 8000,
      pengeluaranTunai: 7000,
      pembayaranPemasokTunai: 10_000,
    });

    const rekap = (kasFisik: number, lainnya: object) =>
      baca(rRekap.POST(permintaan("/api/rekap", { kasAwal: 100_000, kasFisik, ...lainnya })));
    // 100.000 + 50.000 + 8.000 − 7.000 − 10.000 = 141.000
    const kurang = await rekap(140_000, { kunci: true });
    expect(kurang.status).toBe(400);
    const kunci = await rekap(140_000, { kunci: true, keterangan: "kembalian lebih" });
    expect(kunci.isi).toMatchObject({ kasSeharusnya: 141_000, selisih: -1000, terkunci: true });
    expect((await rekap(141_000, {})).status).toBe(400);
    await expect(db.execute(sql`UPDATE rekap_harian SET kas_fisik = 0`)).rejects.toThrow();
  });
});
