import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173/frago-dossier/";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, locale: "zh-CN" },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4173 --strictPort",
    url: baseURL,
  },
});
