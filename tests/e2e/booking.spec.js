import { test, expect } from "@playwright/test";
const movie = "tmdb-157336";
async function choose(page) {
  await page.goto(`./#schedule?movie=${movie}`);
  const dates = page.locator("[data-day]");
  await dates.nth(1).click();
  await page.locator("[data-show]").first().click();
  await expect(
    page.getByRole("button", { name: "Ghế A1", exact: true }),
  ).toBeVisible();
}
async function hold(page) {
  await choose(page);
  await page.getByRole("button", { name: "Ghế A1", exact: true }).click();
  await page.getByRole("button", { name: "Ghế D1 VIP", exact: true }).click();
  await page.locator("#hold").click();
  await expect(
    page.getByRole("heading", { name: "Buổi phim ngon hơn." }),
  ).toBeVisible();
}
test("catalog has 35 real films, artwork loads, search filter and trailer consent work", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./#movies");
  await expect(page.locator("#catalog-grid .film-card")).toHaveCount(35);
  await expect
    .poll(() =>
      page
        .locator(".poster-wrap img")
        .first()
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await page
    .getByRole("searchbox", { name: "Tìm tên phim hoặc đạo diễn" })
    .fill("Interstellar");
  await expect(page.locator("#catalog-grid .film-card")).toHaveCount(1);
  await page.locator(".film-card h3 a").click();
  await page.getByRole("button", { name: "Xem trailer", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Mở trailer trực tiếp trên YouTube" }),
  ).toHaveAttribute("href", /youtube.com\/watch\?v=/);
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  expect(errors).toEqual([]);
});
test("full journey: VIP seats, combo, failed payment retry, QR, reload and admin revenue", async ({
  page,
}) => {
  await hold(page);
  await page.getByRole("button", { name: "Tăng Date Night" }).click();
  await page.getByRole("button", { name: /Tiếp tục · Thanh toán/ }).click();
  await expect(page.locator("#checkout")).toBeDisabled();
  await page.locator("#payment-outcome").selectOption("failure");
  await page.locator("#consent").check();
  await page.locator("#checkout").click();
  await expect(page.getByRole("status")).toContainText("bị từ chối");
  await page.locator("#payment-outcome").selectOption("success");
  await page.locator("#consent").check();
  await page.locator("#checkout").click();
  await expect(
    page.getByRole("heading", { name: "Hẹn bạn tại màn ảnh lớn." }),
  ).toBeVisible();
  await expect(page.locator(".ticket-stub canvas")).toBeVisible();
  await expect(page.locator(".ticket-combos")).toContainText("Date Night × 1");
  await expect(page.locator(".ticket-main")).toContainText("334.000");
  await page.reload();
  await expect(page.locator(".full-ticket")).toBeVisible();
  await page.goto("./#admin");
  await expect(page.locator(".admin-stats")).toContainText("334.000");
});
test("cancel hold releases seats", async ({ page }) => {
  await hold(page);
  await page.getByRole("button", { name: "Hủy giữ chỗ", exact: true }).click();
  await expect(page.getByText("Đã hủy", { exact: true })).toBeVisible();
  await choose(page);
  await expect(
    page.getByRole("button", { name: "Ghế A1", exact: true }),
  ).toBeEnabled();
});
test("expired hold cannot confirm or modify combos", async ({ page }) => {
  await page.clock.install();
  await hold(page);
  await expect(page.locator("[data-countdown]")).toBeVisible();
  await page.clock.fastForward(301000);
  await expect(
    page.getByRole("heading", { name: "Giữ chỗ đã hết hạn", exact: true }),
  ).toBeVisible();
  await expect(page.locator("[data-save-combos]")).toHaveCount(0);
});
test("two tabs race yields one hold", async ({ page, context }) => {
  const second = await context.newPage();
  await Promise.all([choose(page), choose(second)]);
  await Promise.all([
    page.getByRole("button", { name: "Ghế A1", exact: true }).click(),
    second.getByRole("button", { name: "Ghế A1", exact: true }).click(),
  ]);
  await Promise.all([
    page.locator("#hold").click(),
    second.locator("#hold").click(),
  ]);
  await expect
    .poll(
      async () =>
        (await page.locator("[data-save-combos]").count()) +
        (await second.locator("[data-save-combos]").count()),
    )
    .toBe(1);
  const loser = (await page.locator("[data-save-combos]").count())
    ? second
    : page;
  await expect(loser.getByRole("status")).toContainText("cửa sổ khác");
});
test("dashboard movie CRUD, HTML escaping and catalog persistence", async ({
  page,
}) => {
  await page.goto("./#admin");
  await page.getByRole("button", { name: "Phim", exact: true }).click();
  await page.getByRole("button", { name: "Thêm phim mẫu" }).click();
  await page
    .getByLabel("Tên phim", { exact: true })
    .fill("<img src=x onerror=alert(1)>");
  await page.getByLabel("Thể loại", { exact: true }).fill("Phim mẫu");
  await page.getByRole("button", { name: "Lưu phim", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.goto("./#movies");
  await page
    .getByRole("searchbox", { name: "Tìm tên phim hoặc đạo diễn" })
    .fill("<img");
  await expect(page.locator(".film-card h3")).toHaveText(
    "<img src=x onerror=alert(1)>",
  );
  await expect(page.locator(".film-card h3 img")).toHaveCount(0);
});
test("favorites persist and empty filter can recover", async ({ page }) => {
  await page.goto("./#movies");
  await page.locator("[data-favorite]").first().click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.getByRole("button", { name: "Đã lưu", exact: true }).click();
  await expect(page.locator(".film-card")).toHaveCount(1);
  await page
    .getByRole("searchbox", { name: "Tìm tên phim hoặc đạo diễn" })
    .fill("zzzz-no-movie");
  await expect(
    page.getByRole("heading", { name: "Chưa tìm thấy phim" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Xóa bộ lọc" }).click();
  await expect(page.locator(".film-card")).toHaveCount(35);
});
test("dashboard edits existing film, validates schedule overlap and saves combo pricing", async ({
  page,
}) => {
  await page.goto("./#schedule");
  const tomorrow = await page
    .locator("[data-day]")
    .nth(1)
    .getAttribute("data-day");
  await page.goto("./#admin");
  await page.getByRole("button", { name: "Phim", exact: true }).click();
  await page
    .locator("[data-edit-movie]")
    .filter({ hasText: "Chỉnh sửa" })
    .first()
    .click();
  await expect(page.getByLabel("URL poster (HTTPS)")).toHaveValue(/^https:/);
  await page
    .getByLabel("Tên phim", { exact: true })
    .fill("Dune: Bản chỉnh sửa demo");
  await page.getByRole("button", { name: "Lưu phim", exact: true }).click();
  await expect(page.locator("table")).toContainText("Dune: Bản chỉnh sửa demo");
  await page.getByRole("button", { name: "Suất chiếu", exact: true }).click();
  await page.getByRole("button", { name: "Thêm suất", exact: false }).click();
  await page.getByLabel("Ngày giờ", { exact: true }).fill(`${tomorrow}T12:00`);
  await page.getByRole("button", { name: "Lưu suất chiếu" }).click();
  await expect(page.getByRole("status")).toContainText("trùng");
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.getByRole("button", { name: "Combo", exact: true }).click();
  const combo = page.locator('[data-admin-combo="duo"]');
  await combo.getByLabel("Giá mô phỏng (đ)").fill("139000");
  await combo.getByRole("button", { name: "Lưu combo" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await expect(
    page.locator('[data-admin-combo="duo"] input[name=price]'),
  ).toHaveValue("139000");
});
test("all primary routes fit viewport without document overflow", async ({
  page,
}) => {
  for (const hash of [
    "home",
    "movies",
    "schedule",
    "cinemas",
    "tickets",
    "about",
    "guide",
    "admin",
  ]) {
    await page.goto(`./#${hash}`);
    await expect(page.locator("#content h1")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Vé của tôi", exact: true }).first(),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      hash,
    ).toBe(true);
  }
});
