import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/fullstack",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3002/hoa-hoa-cinema/",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "express-desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "express-iphone",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command: "node server/index.js",
    url: "http://127.0.0.1:3002/api/health",
    reuseExistingServer: false,
    env: {
      PORT: "3002",
      ADMIN_PASSWORD: "e2e-test-admin-password",
      SESSION_SECRET: "e2e-only-session-secret-for-test-run-32chars",
      DATA_FILE: "test-results/api-server-state.json",
      FRONTEND_ORIGINS: "http://127.0.0.1:3002",
    },
  },
});
