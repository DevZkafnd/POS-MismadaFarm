import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Izinkan akses dev dari IP jaringan lokal (mis. saat diuji dari HP).
  allowedDevOrigins: ["192.168.18.247"],
  experimental: {
    // Halaman di dalam grup (app) menahan render `{children}` sampai status login
    // selesai dicek di klien (lihat src/app/(app)/layout.tsx), sehingga navigasi
    // ke sana memang tidak "instant". Karena kita tidak mengadopsi Instant
    // Navigation, matikan validasi implisitnya agar tidak menimbulkan galat di
    // terminal dev ("Could not validate that a segment ... has instant navigation").
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  turbopack: {
    resolveAlias: {
      // `unzipper` (dipakai exceljs) merujuk paket AWS opsional untuk membaca zip
      // dari S3. Aplikasi ini tidak memakainya, jadi cukup diganti modul kosong.
      "@aws-sdk/client-s3": "./src/lib/modulKosong.ts",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
