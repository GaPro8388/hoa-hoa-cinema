import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
test("React -> Express full booking, separate guest privacy and authenticated admin", async ({
  page,
  browser,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const requests = [];
  page.on("response", (r) => {
    if (r.url().includes("/api/"))
      requests.push({ url: r.url(), status: r.status() });
  });
  await page.goto("./#schedule?movie=tmdb-157336");
  await page.locator("[data-day]").nth(2).click();
  await page.locator("[data-show]").first().click();
  const seat = test.info().project.name.includes("iphone") ? "C2" : "C1";
  await page.getByRole("button", { name: `Ghế ${seat}`, exact: true }).click();
  await page.locator("#hold").click();
  await expect(page.locator("[data-save-combos]")).toBeVisible();
  await page.getByRole("button", { name: "Tăng Date Night" }).click();
  await page.locator("[data-save-combos]").click();
  await page.locator("#consent").check();
  await page.locator("#checkout").click();
  await expect(page.locator(".ticket-stub canvas")).toBeVisible();
  await expect(page.locator(".ticket-main")).toContainText("219.000");
  await page.reload();
  await expect(page.locator(".full-ticket")).toBeVisible();
  const screenshots =
    process.env.FULLSTACK_SCREENSHOT_DIR ||
    "test-results/fullstack-screenshots";
  await mkdir(screenshots, { recursive: true });
  await page.screenshot({
    path: join(screenshots, `${test.info().project.name}-ticket.png`),
    fullPage: true,
    animations: "disabled",
  });
  const other = await browser.newContext(),
    stranger = await other.newPage();
  await stranger.goto("http://127.0.0.1:3002/hoa-hoa-cinema/#tickets");
  await expect(stranger.locator(".ticket-card")).toHaveCount(0);
  await other.close();
  await page.goto("./#admin");
  await expect(
    page.getByRole("heading", { name: "Đăng nhập quản trị" }),
  ).toBeVisible();
  await page
    .getByLabel("Mật khẩu quản trị", { exact: true })
    .fill("e2e-test-admin-password");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.locator(".admin-stats")).toBeVisible();
  await expect(page.locator(".system-status")).toContainText(
    "Node.js + Express.js",
  );
  await page.screenshot({
    path: join(screenshots, `${test.info().project.name}-dashboard.png`),
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Phim", exact: true }).click();
  await page.getByRole("button", { name: "Thêm phim mẫu" }).click();
  await page
    .getByLabel("Tên phim", { exact: true })
    .fill(`Phim React ${test.info().project.name}`);
  await page.getByLabel("Thể loại", { exact: true }).fill("Phim mẫu");
  await page.getByRole("button", { name: "Lưu phim", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  expect(
    requests.some((r) => r.url.includes("/bookings/hold") && r.status === 200),
  ).toBe(true);
  expect(
    requests.some((r) => r.url.includes("/checkout") && r.status === 200),
  ).toBe(true);
  expect(errors).toEqual([]);
});
