/* Service Worker POS Mismada Farm (F19 / FR-18).
 *
 * Tujuan: menyediakan kerangka aplikasi (app shell) dan data barang saat sinyal
 * lemah. Strategi:
 * - navigasi & berkas statis: network-first, jatuh ke cache bila offline;
 * - /api/barang: network-first, simpan salinan terakhir ke cache.
 * Versi cache dinaikkan (CACHE) setiap kali daftar berkas inti berubah.
 */
const CACHE = "mismada-v2";
const SHELL = ["/", "/jual", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Hanya balasan berhasil yang disimpan; balasan galat tidak boleh jadi salinan. */
function simpan(req, res) {
  const salinan = res.clone();
  caches.open(CACHE).then((c) => c.put(req, salinan));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Data barang: selalu dari jaringan. Salinan di HP hanya dipakai saat jaringan
  // gagal, dan ditandai supaya layar tidak menampilkan stok lama seolah terbaru.
  if (url.pathname === "/api/barang") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) simpan(req, res);
          return res;
        })
        .catch(async (galat) => {
          const salinan = await caches.match(req);
          if (!salinan) throw galat;
          const kepala = new Headers(salinan.headers);
          kepala.set("X-Dari-Salinan", "1");
          return new Response(salinan.body, { status: salinan.status, headers: kepala });
        }),
    );
    return;
  }

  // Navigasi halaman: network-first, jatuh ke cache saat offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) simpan(req, res);
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("/"))),
    );
  }
});
