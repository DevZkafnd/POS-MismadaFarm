import { readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db";
import type { Sesi } from "@/lib/auth/session";
import type { NamaPeran } from "@/lib/auth/peran";
import { formatJumlah } from "@/lib/angka";
import { peringatanHarga, peringatanPenerimaan } from "@/lib/domain/harga";
import { tanggalJakarta } from "@/lib/waktu";
import { isiAkun, konteks, permintaan, satu, siapkanBasis, type BasisUji } from "./alat";

/** Skenario U-43 s.d. U-54, dan U-61 s.d. U-64 (FR-09, FR-16, harga jual Rp 0): temuan uji aplikasi live 29 Desember 2026 (D-01 s.d. D-12). */
const uji = vi.hoisted(() => ({ db: null as Db | null, sesi: null as Sesi | null }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/db", () => ({ getDb: () => uji.db }));
vi.mock("@/lib/auth/session", () => ({ getSesi: async () => uji.sesi }));

import * as rBarang from "@/app/api/barang/route";
import * as rBarangId from "@/app/api/barang/[id]/route";
import * as rHarga from "@/app/api/barang/[id]/harga/route";
import * as rBelanja from "@/app/api/belanja/route";
import * as rKasbon from "@/app/api/kasbon/route";
import * as rLaporan from "@/app/api/laporan/route";
import * as rLini from "@/app/api/lini/route";
import * as rLog from "@/app/api/log/route";
import * as rNotifikasi from "@/app/api/notifikasi/route";
import * as rOpname from "@/app/api/opname/route";
import * as rSetujui from "@/app/api/opname/[id]/setujui/route";
import * as rPelanggan from "@/app/api/pelanggan/route";
import * as rPemasok from "@/app/api/pemasok/route";
import * as rPenerimaan from "@/app/api/penerimaan/route";
import * as rHutang from "@/app/api/hutang/route";
import * as rPengeluaran from "@/app/api/pengeluaran/route";
import * as rPengguna from "@/app/api/pengguna/route";
import * as rPenjualan from "@/app/api/penjualan/route";
import * as rRekap from "@/app/api/rekap/route";
import * as rRetur from "@/app/api/retur/route";
import * as rSumber from "@/app/api/retur/sumber/route";
import * as rTransaksi from "@/app/api/transaksi/route";
import * as rBatal from "@/app/api/transaksi/[id]/batal/route";

let basis: BasisUji;
let akun: Record<NamaPeran, Sesi>;
let db: Db;
let idUmum: number;
let nomor = 0;
beforeAll(async () => {
  basis = await siapkanBasis();
  db = uji.db = basis.db;
  akun = await isiAkun(db);
  idUmum = Number(
    (await satu<{ id: number }>(db, sql`SELECT id_lini id FROM lini_usaha WHERE nama_lini = 'Umum'`)).id,
  );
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

const DASAR = { idLini: 1, tipe: "barang", satuan: "pcs", hargaJualAktif: 5000, hargaBeliTerakhir: 3000 };
const kirimBarang = (isi: object) =>
  baca(rBarang.POST(permintaan("/api/barang", { ...DASAR, namaBarang: `Barang ${++nomor}`, ...isi })));
async function barangBaru(isi: object = {}): Promise<number> {
  const hasil = await kirimBarang(isi);
  expect(hasil.status, JSON.stringify(hasil.isi)).toBe(201);
  return hasil.isi.barang.idBarang;
}
const daftarBarang = async (param: string) =>
  (await baca(rBarang.GET(permintaan(`/api/barang?${param}`)))).isi.barang as {
    idBarang: number;
    favorit: boolean;
    stokMinimum: number;
    stokTotal: number;
  }[];
const idSaja = (daftar: { idBarang: number }[]) => daftar.map((b) => b.idBarang);
async function jual(idBarang: number, jumlah: number, lain: object = {}) {
  const idTransaksi = crypto.randomUUID();
  const items = [{ idBarang, namaItem: "Uji", jumlah, hargaSatuan: 5000, jalurInput: "katalog" }];
  const hasil = await baca(
    rPenjualan.POST(permintaan("/api/penjualan", { idTransaksi, metode: "tunai", items, ...lain })),
  );
  return { idTransaksi, ...hasil };
}
const ubahHarga = (id: number, hargaJual: number, hargaBeli: number) =>
  baca(rHarga.PATCH(permintaan("/", { hargaJual, hargaBeli }, "PATCH"), konteks(id)));
/** Data lama sebelum aturan harga: ditulis langsung karena API kini menolaknya. */
const paksaHarga = (id: number, jualBaru: number, beli: number) =>
  db.execute(sql`UPDATE barang SET harga_jual_aktif = ${jualBaru}, harga_beli_terakhir = ${beli} WHERE id_barang = ${id}`);

describe("D-01 Pemilik ikut melayani", () => {
  it("U-43 Pemilik menjual, retur, dan menerima pelunasan; tercatat atas nama Pemilik", async () => {
    const id = await barangBaru({ stokAwal: 20 });
    const { idTransaksi, status } = await jual(id, 2);
    expect(status).toBe(200);

    const { isi } = await baca(rTransaksi.GET());
    const trx = isi.transaksi.find((t: { idTransaksi: string }) => t.idTransaksi === idTransaksi);
    expect(trx.namaKasir).toBe("pemilik");
    const log = await satu<{ id: number }>(
      db,
      sql`SELECT id_pengguna id FROM log_aktivitas WHERE aksi = 'jual' AND objek = ${`transaksi#${trx.noTransaksi}`}`,
    );
    expect(Number(log.id)).toBe(akun.pemilik.idPengguna);

    const plg = await baca(rPelanggan.POST(permintaan("/api/pelanggan", { nama: "Bu Uji" })));
    const kasbon = await jual(id, 2, {
      metode: "kasbon", idPelanggan: plg.isi.pelanggan.idPelanggan, jatuhTempo: plusHari(7),
    });
    expect(kasbon.status).toBe(200);
    const p = await satu<{ id: number }>(
      db,
      sql`SELECT id_piutang id FROM piutang WHERE id_transaksi = ${kasbon.idTransaksi}`,
    );
    const lunas = await baca(rKasbon.POST(permintaan("/api/kasbon", { idPiutang: Number(p.id), jumlah: 10_000 })));
    expect(lunas.status).toBe(200);
    const d = await satu<{ id: number }>(
      db,
      sql`SELECT id_detail id FROM detail_penjualan WHERE id_transaksi = ${idTransaksi}`,
    );
    const retur = await baca(
      rRetur.POST(
        permintaan("/api/retur", {
          jenis: "pelanggan", idBarang: id, jumlah: 1, alasan: "rusak", idDetailPenjualan: Number(d.id),
        }),
      ),
    );
    expect(retur.status, JSON.stringify(retur.isi)).toBe(201);
  });

  it("U-44 dua akun Pemilik; ubah harga, setujui opname, dan pembatalan tercatat di log", async () => {
    const baru = await baca(
      rPengguna.POST(
        permintaan("/api/pengguna", { nama: "Pemilik Dua", username: "pemilikdua", pin: "482913", peran: "pemilik" }),
      ),
    );
    expect(baru.status, JSON.stringify(baru.isi)).toBeLessThan(300);
    const { id } = await satu<{ id: number }>(
      db,
      sql`SELECT id_pengguna id FROM pengguna WHERE username = 'pemilikdua'`,
    );
    uji.sesi = { ...akun.pemilik, idPengguna: Number(id), username: "pemilikdua" };

    const barang = await barangBaru({ stokAwal: 10 });
    expect((await ubahHarga(barang, 6000, 3500)).status).toBe(200);
    const opname = await baca(
      rOpname.POST(permintaan("/api/opname", { items: [{ idBarang: barang, stokFisik: 9, alasan: "susut" }] })),
    );
    expect((await baca(rSetujui.POST(permintaan("/", {}), konteks(opname.isi.idOpname)))).status).toBe(200);
    const { idTransaksi } = await jual(barang, 1);
    const batal = (alasan: string) =>
      baca(rBatal.POST(permintaan("/", { alasan }), konteks(idTransaksi)));
    expect((await batal("")).status).toBe(400);
    expect((await batal("data uji")).status).toBe(200);

    const aksi = await satu<{ n: string }>(
      db,
      sql`SELECT count(DISTINCT aksi) n FROM log_aktivitas WHERE id_pengguna = ${id}`,
    );
    // tambah barang, ubah harga, opname, setujui, jual, batal
    expect(Number(aksi.n)).toBe(6);
    expect((await baca(rLog.GET(permintaan("/api/log")))).status).toBe(200);
  });
});

describe("D-02 favorit", () => {
  it("U-45 bawaan tidak favorit, bisa ditandai, dan tidak lepas bila form lama menyimpan", async () => {
    const id = await barangBaru();
    expect(idSaja(await daftarBarang("favorit=1&limit=200"))).not.toContain(id);

    const ubah = (lain: object) =>
      baca(
        rBarangId.PATCH(
          permintaan(
            "/",
            { namaBarang: `Favorit ${id}`, idLini: 1, satuan: "pcs", stokMinimum: 2, cepatRusak: false, ...lain },
            "PATCH",
          ),
          konteks(id),
        ),
      );
    expect((await ubah({ favorit: true })).status).toBe(200);
    expect(idSaja(await daftarBarang("favorit=1"))).toContain(id);
    expect((await ubah({})).isi.barang).toMatchObject({ favorit: true, stokMinimum: 2 });
    expect((await ubah({ favorit: false })).status).toBe(200);
    expect(idSaja(await daftarBarang("favorit=1"))).not.toContain(id);

    sebagai("kasir");
    expect((await ubah({ favorit: true })).status).toBe(403);
  });
});

describe("D-04 angka", () => {
  it('U-46 "15.000" dari basis data tampil 15, dan API mengirim angka', async () => {
    expect(formatJumlah("15.000")).toBe("15");
    expect(formatJumlah("1.500")).toBe("1,5");
    expect(formatJumlah(1500)).toBe("1.500");
    expect(formatJumlah(-2)).toBe("-2");

    const id = await barangBaru({ stokAwal: 4, stokMinimum: 15, tglKedaluwarsa: plusHari(3) });
    const cari = (d: { idBarang: number }[]) => d.find((b) => b.idBarang === id);
    expect(cari(await daftarBarang("limit=200"))).toMatchObject({ stokMinimum: 15, stokTotal: 4 });
    const notif = (await baca(rNotifikasi.GET())).isi;
    expect(cari(notif.stokRendah)).toMatchObject({ stokMinimum: 15, stokTotal: 4 });
    expect(
      notif.hampirKedaluwarsa.every((b: { jumlahSisa: unknown }) => typeof b.jumlahSisa === "number"),
    ).toBe(true);
    expect(cari((await baca(rBelanja.GET())).isi.belanja)).toMatchObject({ stokMinimum: 15, kekurangan: 11 });
  });
});

describe("D-05 dan D-06 harga", () => {
  it("U-47 barang tanpa harga ditolak di Tambah, Ubah Harga, dan Penerimaan; jasa boleh", async () => {
    expect((await kirimBarang({ hargaJualAktif: 0 })).status).toBe(400);
    const tanpaBeli = await kirimBarang({ hargaBeliTerakhir: 0 });
    expect(tanpaBeli.status).toBe(400);
    expect(tanpaBeli.isi.pesan).toContain("Harga beli wajib diisi");
    expect((await kirimBarang({ tipe: "jasa", hargaJualAktif: 0, hargaBeliTerakhir: 0 })).status).toBe(201);

    const id = await barangBaru();
    expect((await ubahHarga(id, 0, 3000)).status).toBe(400);
    expect((await ubahHarga(id, 5000, 0)).status).toBe(400);
    // Rugi atau janggal hanya diperingatkan.
    expect((await ubahHarga(id, 5000, 6000)).status).toBe(200);

    const pemasok = await baca(rPemasok.POST(permintaan("/api/pemasok", { nama: "Pemasok Harga" })));
    const terima = await baca(
      rPenerimaan.POST(
        permintaan("/api/penerimaan", {
          idPemasok: pemasok.isi.pemasok.idPemasok,
          jenis: "tunai",
          items: [{ idBarang: id, jumlah: 1, hargaBeli: 0 }],
        }),
      ),
    );
    expect(terima.status).toBe(400);
    expect(terima.isi.pesan).toContain("Harga beli wajib diisi");

    expect(peringatanHarga(5000, 6000)).toContain("rugi");
    expect(peringatanHarga(5000, 999)).toContain("jauh di bawah");
    expect(peringatanHarga(5000, 1000)).toBeNull();
    expect(peringatanHarga(5000, 5000)).toBeNull();
  });

  it("U-70 daftar barang tidak lagi terpotong di 200", async () => {
    await db.execute(sql`INSERT INTO barang (nama_barang, id_lini, tipe, satuan, harga_jual_aktif, harga_beli_terakhir)
      SELECT 'Banyak ' || n, 1, 'barang', 'pcs', 5000, 3000 FROM generate_series(1, 253) n`);
    const { isi } = await baca(rBarang.GET(permintaan("/api/barang?q=Banyak&limit=1000")));
    expect(isi.barang).toHaveLength(253);
    expect(isi.total).toBe(253);
    await db.execute(sql`UPDATE barang SET aktif = false WHERE nama_barang LIKE 'Banyak %'`);
  });

  it("U-48 saringan harga kosong hanya untuk Pemilik", async () => {
    const beli0 = await barangBaru();
    const jual0 = await barangBaru();
    await paksaHarga(beli0, 5000, 0);
    await paksaHarga(jual0, 0, 3000);
    const kosong = idSaja(await daftarBarang("harga=beli_kosong&limit=200"));
    expect(kosong).toContain(beli0);
    expect(kosong).not.toContain(jual0);
    expect(idSaja(await daftarBarang("harga=jual_kosong&limit=200"))).toContain(jual0);

    const terpotong = (await baca(rBarang.GET(permintaan("/api/barang?limit=1")))).isi;
    expect(terpotong.barang).toHaveLength(1);
    expect(terpotong.total).toBeGreaterThan(1);

    sebagai("kasir");
    expect((await baca(rBarang.GET(permintaan("/api/barang?harga=beli_kosong")))).status).toBe(403);
  });
});

describe("FR-09 batas retur, FR-16 hutang jatuh tempo, harga jual Rp 0", () => {
  const stok = async (id: number) =>
    Number((await satu<{ s: string }>(db, sql`SELECT stok_total s FROM v_stok_barang WHERE id_barang = ${id}`)).s);
  const retur = (idBarang: number, jumlah: number, lain: object) =>
    baca(rRetur.POST(permintaan("/api/retur", { idBarang, jumlah, alasan: "rusak", ...lain })));
  const sisa = async (jenis: string, id: number) =>
    (await baca(rSumber.GET(permintaan(`/api/retur/sumber?jenis=${jenis}&idBarang=${id}`)))).isi.sumber.map(
      (s: { sisa: number }) => s.sisa,
    );
  const pemasokBaru = async () =>
    (await baca(rPemasok.POST(permintaan("/api/pemasok", { nama: `Pemasok ${++nomor}` })))).isi.pemasok;
  const terima = async (idBarang: number, jumlah: number, lain: object = {}) => {
    const p = await pemasokBaru();
    const hasil = await baca(
      rPenerimaan.POST(
        permintaan("/api/penerimaan", {
          idPemasok: p.idPemasok, jenis: "tunai", items: [{ idBarang, jumlah, hargaBeli: 3000 }], ...lain,
        }),
      ),
    );
    expect(hasil.status, JSON.stringify(hasil.isi)).toBe(200);
    return { ...p, idPenerimaan: hasil.isi.idPenerimaan as number };
  };
  const detailJual = async (idTransaksi: string) =>
    Number(
      (await satu<{ id: number }>(db, sql`SELECT id_detail id FROM detail_penjualan WHERE id_transaksi = ${idTransaksi}`)).id,
    );

  it("U-61 retur pelanggan tidak bisa melebihi yang dibeli, termasuk bila dicicil atau bersamaan", async () => {
    const id = await barangBaru({ stokAwal: 20 });
    const { idTransaksi } = await jual(id, 3);
    const asal = { jenis: "pelanggan", idDetailPenjualan: await detailJual(idTransaksi) };
    expect((await retur(id, 4, asal)).status).toBe(400);
    expect(await stok(id)).toBe(17);
    expect((await retur(id, 1.5, asal)).status).toBe(201);
    expect(await sisa("pelanggan", id)).toEqual([1.5]);
    const lebih = await retur(id, 2, asal);
    expect(lebih.status).toBe(400);
    expect(lebih.isi.pesan).toContain("tinggal 1,5 pcs");
    // Dua retur untuk sisa yang sama: hanya satu yang lolos.
    const dua = await Promise.all([retur(id, 1.5, asal), retur(id, 1.5, asal)]);
    expect(dua.map((d) => d.status).sort()).toEqual([201, 400]);
    expect(await stok(id)).toBe(20);
    expect(await sisa("pelanggan", id)).toEqual([0]);

    const batal = await jual(id, 2);
    await baca(rBatal.POST(permintaan("/", { alasan: "uji" }), konteks(batal.idTransaksi)));
    expect(
      (await retur(id, 1, { jenis: "pelanggan", idDetailPenjualan: await detailJual(batal.idTransaksi) })).status,
    ).toBe(400);
    expect(await stok(id)).toBe(20);
  });

  it("U-62 retur pemasok dibatasi jumlah diterima dan stok yang ada", async () => {
    const id = await barangBaru({ stokAwal: 10 });
    const { idPenerimaan } = await terima(id, 5);
    const asal = { jenis: "pemasok", idPenerimaan };
    expect((await retur(id, 6, asal)).status).toBe(400);
    expect((await retur(id, 4, asal)).status).toBe(201);
    expect(await sisa("pemasok", id)).toEqual([1]);
    expect((await retur(id, 2, asal)).status).toBe(400);
    expect(await stok(id)).toBe(11);
    // Tanpa rujukan: batasnya stok.
    const lebih = await retur(id, 12, { jenis: "pemasok" });
    expect(lebih.status).toBe(400);
    expect(lebih.isi.pesan).toContain("Stok di warung tinggal 11 pcs");
    expect((await retur(id, 11, { jenis: "pemasok" })).status).toBe(201);
    expect(await stok(id)).toBe(0);

    const lain = await barangBaru({ stokAwal: 5 });
    expect((await retur(lain, 1, asal)).status).toBe(400);
  });

  it("U-63 hutang pemasok jatuh tempo ≤ 3 hari atau lewat tampil di Notifikasi, hanya untuk Pemilik", async () => {
    const id = await barangBaru();
    const kredit = (n: number | null) =>
      terima(id, 2, { jenis: "kredit", jatuhTempo: n === null ? null : plusHari(n) });
    const lewat = await kredit(-1);
    const batas = await kredit(3);
    const jauh = await kredit(4);
    const tanpa = await kredit(null);
    const lunas = await kredit(1);
    const h = await satu<{ id: number }>(
      db,
      sql`SELECT id_hutang id FROM hutang_pemasok WHERE id_penerimaan = ${lunas.idPenerimaan}`,
    );
    await baca(rHutang.POST(permintaan("/api/hutang", { idHutang: Number(h.id), jumlah: 6000 })));

    const { hutangJatuhTempo } = (await baca(rNotifikasi.GET())).isi;
    const nama = hutangJatuhTempo.map((x: { namaPemasok: string }) => x.namaPemasok);
    expect(nama).toEqual([lewat.nama, batas.nama]);
    expect(nama).not.toContain(jauh.nama);
    expect(nama).not.toContain(tanpa.nama);
    expect(hutangJatuhTempo[0]).toMatchObject({ saldo: 6000, jatuhTempo: plusHari(-1) });

    sebagai("kasir");
    expect((await baca(rNotifikasi.GET())).isi.hutangJatuhTempo).toEqual([]);
  });

  it("U-64 Penerimaan memperingatkan harga jual Rp 0 tanpa menghalangi", async () => {
    expect(peringatanPenerimaan("barang", 0, 3000)).toContain("Harga jual barang ini masih Rp 0");
    expect(peringatanPenerimaan("barang", 0, 0)).toContain("masih Rp 0");
    expect(peringatanPenerimaan("barang", 5000, 6000)).toContain("rugi");
    expect(peringatanPenerimaan("barang", 5000, 3000)).toBeNull();
    expect(peringatanPenerimaan("jasa", 0, 0)).toBeNull();

    const id = await barangBaru();
    await paksaHarga(id, 0, 3000);
    sebagai("kasir");
    await terima(id, 2);
    expect(await stok(id)).toBe(2);
  });

  describe("pembatalan sesudah retur hanya mengembalikan stok yang belum diretur", () => {
    const batalkan = (idTransaksi: string) =>
      baca(rBatal.POST(permintaan("/", { alasan: "uji" }), konteks(idTransaksi)));

    it("U-66 jual 3, retur 1, batal: stok kembali 3, bukan 4", async () => {
      const id = await barangBaru({ stokAwal: 3 });
      const { idTransaksi } = await jual(id, 3);
      expect(await stok(id)).toBe(0);
      const asal = { jenis: "pelanggan", idDetailPenjualan: await detailJual(idTransaksi) };
      expect((await retur(id, 1, asal)).status).toBe(201);
      expect(await stok(id)).toBe(1);
      expect((await batalkan(idTransaksi)).status).toBe(200);
      expect(await stok(id)).toBe(3);
    });

    it("U-67 barang titipan: jual 3, retur 1, batal: stok kembali 3", async () => {
      const id = await barangBaru();
      await terima(id, 3, { jenis: "titipan" });
      const { idTransaksi } = await jual(id, 3);
      expect(await stok(id)).toBe(0);
      const asal = { jenis: "pelanggan", idDetailPenjualan: await detailJual(idTransaksi) };
      expect((await retur(id, 1, asal)).status).toBe(201);
      expect((await batalkan(idTransaksi)).status).toBe(200);
      expect(await stok(id)).toBe(3);
    });

    it("U-68 semua sudah diretur, retur pecahan, dan dua baris barang yang sama", async () => {
      const habis = await barangBaru({ stokAwal: 3 });
      const t1 = await jual(habis, 3);
      const d1 = await detailJual(t1.idTransaksi);
      await retur(habis, 1, { jenis: "pelanggan", idDetailPenjualan: d1 });
      await retur(habis, 2, { jenis: "pelanggan", idDetailPenjualan: d1 });
      expect((await batalkan(t1.idTransaksi)).status).toBe(200);
      expect(await stok(habis)).toBe(3);

      const id = await barangBaru({ stokAwal: 5 });
      const baris = (jumlah: number) => ({
        idBarang: id, namaItem: "Uji", jumlah, hargaSatuan: 5000, jalurInput: "katalog",
      });
      const t2 = await jual(id, 0, { items: [baris(3), baris(2)] });
      expect(t2.status).toBe(200);
      const d2 = await satu<{ id: number }>(
        db,
        sql`SELECT id_detail id FROM detail_penjualan WHERE id_transaksi = ${t2.idTransaksi} AND jumlah = 3`,
      );
      await retur(id, 0.5, { jenis: "pelanggan", idDetailPenjualan: Number(d2.id) });
      expect((await batalkan(t2.idTransaksi)).status).toBe(200);
      expect(await stok(id)).toBe(5);
    });

    it("U-69 retur dan dua pembatalan bersamaan tidak menggandakan stok", async () => {
      const id = await barangBaru({ stokAwal: 3 });
      const { idTransaksi } = await jual(id, 3);
      const asal = { jenis: "pelanggan", idDetailPenjualan: await detailJual(idTransaksi) };
      const hasil = await Promise.all([retur(id, 1, asal), batalkan(idTransaksi), batalkan(idTransaksi)]);
      expect(hasil.slice(1).map((h) => h.status).sort()).toEqual([200, 400]);
      expect(await stok(id)).toBe(3);
    });
  });
});

describe("Kas dan laba (basis terpisah agar angkanya pasti)", () => {
  let lain: BasisUji;
  const utama = () => ({ db: basis.db, akun });
  let simpanan: ReturnType<typeof utama>;
  beforeAll(async () => {
    simpanan = utama();
    lain = await siapkanBasis();
    db = uji.db = lain.db;
    akun = await isiAkun(db);
  }, 60_000);
  afterAll(async () => {
    db = uji.db = simpanan.db;
    akun = simpanan.akun;
    await lain?.tutup();
  });
  const laporan = async () =>
    (await baca(rLaporan.GET(permintaan(`/api/laporan?dari=${hariIni}&sampai=${hariIni}`)))).isi;

  it("U-49 laporan menandai laba tanpa harga beli, bukan margin 100%", async () => {
    const lengkap = await barangBaru({ stokAwal: 10 });
    const kosong = await barangBaru();
    const jasa = await barangBaru({ tipe: "jasa", hargaBeliTerakhir: 0 });
    await paksaHarga(kosong, 5000, 0);
    expect((await jual(lengkap, 1)).status).toBe(200);
    await jual(kosong, 2, { izinkanStokKurang: true });
    await jual(jasa, 1);

    const isi = await laporan();
    const baris = (id: number) => isi.marginBarang.find((b: { idBarang: number }) => b.idBarang === id);
    expect(baris(lengkap)).toMatchObject({ marginPersen: 40, labaBelumAkurat: false });
    expect(baris(kosong)).toMatchObject({ marginPersen: null, labaBelumAkurat: true });
    expect(baris(jasa)).toMatchObject({ labaBelumAkurat: false });
    expect(isi.belumAkurat).toEqual({ jumlahBarang: 1, omzetBarang: 10_000, omzetManual: 0 });
  });

  it("U-50 rekap berselisih tanpa keterangan (atau spasi saja) tidak bisa dikunci", async () => {
    const seharusnya = 100_000 + 20_000;
    const rekap = (kasFisik: number, keterangan: string | null) =>
      baca(rRekap.POST(permintaan("/api/rekap", { kasAwal: 100_000, kasFisik, keterangan, kunci: true })));
    for (const ket of [null, "", "   "]) expect((await rekap(seharusnya - 500, ket)).status).toBe(400);
    const n = await satu<{ n: string }>(db, sql`SELECT count(*) n FROM rekap_harian WHERE status_kunci`);
    expect(Number(n.n)).toBe(0);
  });

  it("U-51 lini Umum: hanya pengeluaran, hanya di konsolidasi (BR-10)", async () => {
    const nama = async (param = "") =>
      (await baca(rLini.GET(permintaan(`/api/lini${param}`)))).isi.lini.map((l: { namaLini: string }) => l.namaLini);
    expect(await nama()).not.toContain("Umum");
    expect(await nama("?untuk=pengeluaran")).toContain("Umum");

    expect((await kirimBarang({ idLini: idUmum })).status).toBe(400);
    const manual = await baca(
      rPenjualan.POST(
        permintaan("/api/penjualan", {
          idTransaksi: crypto.randomUUID(),
          metode: "tunai",
          items: [{ idLini: idUmum, namaItem: "Lain", jumlah: 1, hargaSatuan: 1000, jalurInput: "manual" }],
        }),
      ),
    );
    expect(manual.status).toBe(400);
    expect(manual.isi.pesan).toContain("Umum");

    const sebelum = await laporan();
    sebagai("kasir");
    const keluar = await baca(
      rPengeluaran.POST(permintaan("/api/pengeluaran", { idLini: idUmum, kategori: "Listrik", jumlah: 4000 })),
    );
    expect(keluar.status).toBe(201);
    sebagai("pemilik");
    const isi = await laporan();
    expect(isi.konsolidasi.pengeluaran).toBe(sebelum.konsolidasi.pengeluaran + 4000);
    expect(isi.pengeluaranUmum).toBe(4000);
    expect(isi.perLini).toEqual(sebelum.perLini);
  });

  it("U-52 data nonaktif hilang dari daftar, rekap, dan laporan tanpa dihapus (D-07)", async () => {
    const id = await barangBaru({ stokAwal: 1, stokMinimum: 5, namaBarang: "QA Barang" });
    await baca(rPemasok.POST(permintaan("/api/pemasok", { nama: "QA Pemasok" })));
    await baca(rPelanggan.POST(permintaan("/api/pelanggan", { nama: "QA Pelanggan" })));
    const keluar = (await laporan()).konsolidasi.pengeluaran;
    await db.execute(sql`UPDATE barang SET aktif = false WHERE nama_barang LIKE 'QA%'`);
    await db.execute(sql`UPDATE pemasok SET aktif = false WHERE nama LIKE 'QA%'`);
    await db.execute(sql`UPDATE pelanggan SET aktif = false WHERE nama LIKE 'QA%'`);
    await db.execute(sql`UPDATE pengeluaran SET aktif = false WHERE id_lini = ${idUmum}`);

    expect(idSaja(await daftarBarang("limit=200"))).not.toContain(id);
    const semua = JSON.stringify([
      (await baca(rBelanja.GET())).isi,
      (await baca(rNotifikasi.GET())).isi,
      (await baca(rPemasok.GET())).isi,
      (await baca(rPelanggan.GET())).isi,
    ]);
    expect(semua).not.toContain("QA ");
    expect((await laporan()).konsolidasi.pengeluaran).toBe(keluar - 4000);
    expect((await baca(rRekap.GET(permintaan("/api/rekap")))).isi.komponen.pengeluaranTunai).toBe(keluar - 4000);
    const n = await satu<{ n: string }>(db, sql`SELECT count(*) n FROM barang WHERE id_barang = ${id}`);
    expect(Number(n.n)).toBe(1);
  });
});

describe("Migrasi dan pemasangan", () => {
  it("U-53 migrasi bisa dibatalkan lalu dipasang lagi; ketiga trigger pengaman utuh", async () => {
    const lain = await siapkanBasis();
    try {
      const jalankan = async (nama: string) => {
        const isi = readFileSync(`migrasi/2026-12-29-favorit-umum-nonaktif${nama}.sql`, "utf8");
        for (const q of isi.replace(/--.*$/gm, "").split(";")) {
          if (q.trim()) await lain.db.execute(sql.raw(q));
        }
      };
      const hitung = async () => ({
        kolom: Number(
          (
            await satu<{ n: string }>(
              lain.db,
              sql`SELECT count(*) n FROM information_schema.columns
                   WHERE table_schema = current_schema() AND column_name IN ('favorit', 'aktif')
                     AND table_name IN ('barang', 'pemasok', 'pelanggan', 'pengeluaran')`,
            )
          ).n,
        ),
        umum: Number(
          (await satu<{ n: string }>(lain.db, sql`SELECT count(*) n FROM lini_usaha WHERE nama_lini = 'Umum'`)).n,
        ),
        trigger: Number(
          (
            await satu<{ n: string }>(
              lain.db,
              sql`SELECT count(*) n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
                   WHERE NOT t.tgisinternal AND t.tgenabled = 'O' AND c.relnamespace = current_schema()::regnamespace`,
            )
          ).n,
        ),
      });
      const awal = await hitung();
      expect(awal).toMatchObject({ kolom: 5, umum: 1 });
      expect(awal.trigger).toBeGreaterThanOrEqual(3);
      await jalankan(".batal");
      expect(await hitung()).toEqual({ kolom: 0, umum: 0, trigger: awal.trigger });
      await jalankan("");
      await jalankan("");
      expect(await hitung()).toEqual(awal);
    } finally {
      await lain.tutup();
    }
  }, 60_000);

  it("U-54 manifest memuat ikon PNG 192, 512, dan maskable dengan ukuran yang benar (D-12)", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
    expect(manifest.display).toBe("standalone");
    const png = manifest.icons.filter((i: { type: string }) => i.type === "image/png");
    expect(png.map((i: { sizes: string; purpose: string }) => `${i.sizes} ${i.purpose}`)).toEqual([
      "192x192 any", "512x512 any", "192x192 maskable", "512x512 maskable",
    ]);
    const ukuran = (berkas: string) => {
      const b = readFileSync(`public${berkas}`);
      return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
    };
    for (const i of png) expect(ukuran(i.src)).toBe(i.sizes);
    expect(ukuran("/apple-touch-icon.png")).toBe("180x180");
  });
});
