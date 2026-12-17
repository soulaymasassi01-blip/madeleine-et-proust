import { defineConfig } from "@playwright/test";
/** Chromium du système si CHROME_PATH est défini, sinon celui de Playwright. */
export default defineConfig({
  testDir: "tests/e2e", workers: 1, timeout: 60_000, reporter: [["list"]], snapshotPathTemplate: "{testDir}/{arg}{ext}",
  use: { baseURL: "http://localhost:3200", locale: "fr-FR", timezoneId: "Africa/Tunis", launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] } },
  webServer: { command: "rm -rf /tmp/mp-e2e && npx next start -p 3200", url: "http://localhost:3200/robots.txt", reuseExistingServer: false, env: { DEMO_MODE: "true", DEMO_DATA_DIR: "/tmp/mp-e2e" } },
});
