import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
const output = process.env.SCREENSHOT_DIR || "test-results/screenshots";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(
    process.env.DEMO_URL || "http://127.0.0.1:4173/hoa-hoa-cinema/",
  );
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.screenshot({
    path: join(output, "hoa-hoa-cinema-desktop.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: join(output, "hoa-hoa-cinema-mobile.png"),
    fullPage: true,
  });
} finally {
  await browser.close();
}
