import { chromium, devices } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const output = process.env.SCREENSHOT_DIR || "test-results/screenshots";
const url = process.env.DEMO_URL || "http://127.0.0.1:4173/hoa-hoa-cinema/";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const report = [];
async function capture(page, name, fullPage = false) {
  await page.locator("#content h1").waitFor();
  await page.evaluate(() =>
    document.querySelectorAll("img").forEach((img) => (img.loading = "eager")),
  );
  await page.waitForFunction(() =>
    [...document.images].every((img) => img.complete),
  );
  const images = await page.locator("img").evaluateAll((imgs) =>
    imgs.map((img) => ({
      src: img.getAttribute("src"),
      ok: img.naturalWidth > 0,
    })),
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > innerWidth + 1,
  );
  await page.screenshot({
    path: join(output, `${name}.png`),
    fullPage,
    animations: "disabled",
  });
  report.push({ name, viewport: page.viewportSize(), overflow, images });
  if (overflow || images.some((img) => !img.ok))
    throw new Error(`Visual acceptance failed: ${name}`);
}
try {
  for (const [name, options] of [
    ["desktop", { viewport: { width: 1440, height: 1000 } }],
    ["ipad", { ...devices["iPad Mini"] }],
    ["iphone", { ...devices["iPhone 13"] }],
    ["android", { ...devices["Pixel 7"] }],
  ]) {
    const context = await browser.newContext(options);
    const page = await context.newPage();
    await page.goto(url);
    await capture(page, `${name}-home`);
    await page.goto(`${url}#movies`);
    await capture(page, `${name}-catalog`);
    await page.goto(`${url}#movie/tmdb-157336`);
    await capture(page, `${name}-detail`);
    await page.goto(`${url}#schedule?movie=tmdb-157336`);
    await page.locator("[data-day]").nth(1).click();
    await capture(page, `${name}-schedule`);
    await page.locator("[data-show]").first().click();
    await capture(page, `${name}-seats`);
    await page.getByRole("button", { name: "Ghế A1", exact: true }).click();
    await page.getByRole("button", { name: "Ghế D1 VIP", exact: true }).click();
    await page.locator("#hold").click();
    await page.locator("[data-save-combos]").waitFor();
    await capture(page, `${name}-combos`);
    await page.getByRole("button", { name: "Tăng Date Night" }).click();
    await page.locator("[data-save-combos]").click();
    await page.locator("#consent").waitFor();
    await capture(page, `${name}-checkout`);
    await page.locator("#consent").check();
    await page.locator("#checkout").click();
    await page.locator(".ticket-stub canvas").waitFor();
    await capture(page, `${name}-ticket`);
    await page.goto(`${url}#admin`);
    await capture(page, `${name}-dashboard`);
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(
    join(output, "visual-acceptance.json"),
    JSON.stringify(report, null, 2),
  );
}
console.log(
  `PASS: ${report.length} screenshots, all images decoded, no document overflow.`,
);
