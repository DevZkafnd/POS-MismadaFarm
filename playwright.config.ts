import { defineConfig } from "@playwright/test";

/**
 * Konfigurasi uji E2E (Fase 0d). Fokus: menangkap bukti tangkapan layar nyata
 * dari aplikasi yang berjalan, pada dua ukuran ponsel (360×640 dan 390×844).
 *
 * Jalankan (server dev harus hidup di http://localhost:3000):
 *   $env:E2E_PIN="123456"; npx playwright test
 */
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "off",
    video: "off",
  },
  projects: [
    {
      name: "ponsel-360x640",
      use: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 },
    },
    {
      name: "ponsel-390x844",
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
    },
  ],
});
