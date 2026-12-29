import postgres from "postgres";
import { berhentiBilaGagal, jalankanPg } from "./pg";

/**
 * Uji pulihkan berkas cadangan ke PostgreSQL LOKAL, lalu periksa isinya.
 *
 *   UJI_DATABASE_URL=postgres://postgres:...@127.0.0.1:5432/postgres \
 *     npm run restore:uji -- cadangan/pos-mismada-....dump
 *
 * Skrip membuat basis data baru, tidak menimpa apa pun, dan menolak alamat
 * selain komputer ini supaya tidak pernah menyentuh produksi.
 */
async function main(): Promise<void> {
  const url = process.env.UJI_DATABASE_URL;
  const berkas = process.argv[2];
  if (!url || !berkas) throw new Error("Isi UJI_DATABASE_URL dan sebutkan berkas .dump.");
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("Restore uji hanya boleh ke basis data di komputer ini.");
  }

  const nama = `uji_restore_${Date.now()}`;
  const admin = postgres(url, { max: 1 });
  await admin.unsafe(`CREATE DATABASE ${nama}`);
  await admin.end();

  const tujuan = new URL(url);
  tujuan.pathname = `/${nama}`;
  const mulai = Date.now();
  berhentiBilaGagal(
    "RESTORE",
    jalankanPg(
      "pg_restore",
      ["--no-owner", "--no-privileges", "--exit-on-error", "--dbname", nama, berkas],
      tujuan.href,
    ),
  );

  const db = postgres(tujuan.href, { max: 1 });
  const [struktur] = await db`
    SELECT (SELECT count(*)::int FROM information_schema.tables
             WHERE table_schema = 'public' AND table_type = 'BASE TABLE') AS tabel,
           (SELECT count(*)::int FROM information_schema.views WHERE table_schema = 'public') AS view,
           (SELECT count(*)::int FROM pg_trigger WHERE NOT tgisinternal) AS trigger`;
  const [isi] = await db`
    SELECT (SELECT count(*)::int FROM barang) AS barang,
           (SELECT count(*)::int FROM transaksi_penjualan) AS transaksi,
           (SELECT coalesce(sum(total), 0)::text FROM transaksi_penjualan) AS nilai_transaksi,
           (SELECT coalesce(sum(stok_total), 0)::text FROM v_stok_barang) AS stok,
           (SELECT count(*)::int FROM log_aktivitas) AS log`;
  await db.end();

  console.log(`Basis data uji : ${nama} (${Date.now() - mulai} ms)`);
  console.log("Struktur       :", { ...struktur });
  console.log("Isi            :", { ...isi });
  if (struktur.tabel !== 23 || struktur.view !== 1 || struktur.trigger !== 4) {
    throw new Error("Struktur tidak lengkap (harus 23 tabel, 1 view, 4 trigger).");
  }
  console.log("RESTORE LULUS");
}

main().catch((e: Error) => {
  console.error("RESTORE GAGAL:", e.message);
  process.exit(1);
});
