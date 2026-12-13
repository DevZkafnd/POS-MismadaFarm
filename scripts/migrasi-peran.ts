import postgres from "postgres";
import { config } from "dotenv";

config({ path: ".env.local" });

/**
 * Migrasi sekali jalan (idempoten) untuk menghapus peran "penerus_usaha"
 * dan akunnya — cukup dua peran/akun: Pemilik & Kasir.
 *
 * Akun berperan penerus yang TIDAK punya jejak data (mis. akun QA) dihapus.
 * Akun yang punya jejak (log aktivitas, transaksi, opname, dll.) TIDAK dihapus
 * agar riwayat tidak hilang (BR-13 / FR-17); perannya dialihkan ke Pemilik dan
 * akunnya dinonaktifkan sehingga tidak lagi muncul di layar login.
 *
 * Catatan: tabel riwayat_harga bersifat tambah-saja (BR-01), jadi jejak FK
 * tidak dipindahkan — cukup peran yang dialihkan.
 *
 * Aman dijalankan berulang kali.
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tidak diatur");

  const sql = postgres(url, { max: 1 });
  try {
    await sql.begin(async (tx) => {
      const barisPeran = await tx`
        SELECT id_peran FROM peran WHERE nama_peran = 'penerus_usaha'
      `;
      if (barisPeran.length === 0) {
        console.log("Peran 'penerus_usaha' tidak ada — migrasi dilewati.");
        return;
      }
      const idPenerus = barisPeran[0].id_peran;

      const barisPemilik = await tx`
        SELECT id_peran FROM peran WHERE nama_peran = 'pemilik'
      `;
      if (barisPemilik.length === 0) throw new Error("Peran 'pemilik' tidak ditemukan");
      const idPemilik = barisPemilik[0].id_peran;

      const akunPenerus = (
        await tx`SELECT id_pengguna FROM pengguna WHERE id_peran = ${idPenerus}`
      ).map((r) => Number(r.id_pengguna));
      console.log(`Akun berperan penerus_usaha: ${akunPenerus.join(", ") || "(tidak ada)"}`);

      // Akun mana yang masih dirujuk tabel lain (punya jejak).
      const berjejak = new Set<number>();
      const kolomFk = await tx`
        SELECT tc.table_name, kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON kcu.constraint_name = tc.constraint_name
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND ccu.table_name = 'pengguna'
      `;
      for (const { table_name, column_name } of kolomFk) {
        const rows = await tx`
          SELECT DISTINCT ${tx(column_name)} AS id
          FROM ${tx(table_name)}
          WHERE ${tx(column_name)} = ANY(${akunPenerus})
        `;
        for (const r of rows) if (r.id !== null) berjejak.add(Number(r.id));
      }

      const punyaJejak = akunPenerus.filter((id) => berjejak.has(id));
      const tanpaJejak = akunPenerus.filter((id) => !berjejak.has(id));

      // 1. Akun berjejak → peran dialihkan ke Pemilik + dinonaktifkan.
      if (punyaJejak.length > 0) {
        const hasil = await tx`
          UPDATE pengguna SET id_peran = ${idPemilik}, aktif = false
          WHERE id_pengguna = ANY(${punyaJejak})
        `;
        console.log(`Akun berjejak dialihkan ke Pemilik & dinonaktifkan: ${hasil.count}`);
      }

      // 2. Akun tanpa jejak → dihapus.
      if (tanpaJejak.length > 0) {
        const hasil = await tx`DELETE FROM pengguna WHERE id_pengguna = ANY(${tanpaJejak})`;
        console.log(`Akun tanpa jejak dihapus: ${hasil.count}`);
      }

      // 3. Hapus baris peran penerus_usaha.
      const hapusPeran = await tx`DELETE FROM peran WHERE id_peran = ${idPenerus}`;
      console.log(`Peran 'penerus_usaha' dihapus: ${hapusPeran.count}`);
    });
    console.log("✓ Migrasi peran selesai");
  } catch (err) {
    console.error("Gagal migrasi:", err);
    throw err;
  } finally {
    await sql.end();
  }
}

main();
