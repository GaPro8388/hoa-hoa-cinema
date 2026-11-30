import { test, expect } from "@playwright/test";
async function choose(page) {
  await page
    .getByRole("button", { name: "Chọn suất chiếu", exact: true })
    .click();
  await page.locator("[data-show]").first().click();
}
test("cancel releases hold and schedule link works on the same route", async ({
  page,
}) => {
  await page.goto("./#schedule");
  await page.locator("[data-show]").first().click();
  await page.getByRole("link", { name: "Trở về lịch chiếu" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Chọn suất chiếu",
  );
  await page.locator("[data-show]").first().click();
  await page.getByRole("button", { name: "Ghế A1", exact: true }).click();
  await page.getByRole("button", { name: "Giữ ghế & tiếp tục" }).click();
  await page.getByRole("button", { name: "Hủy giữ chỗ" }).click();
  await expect(page.getByText("Đã hủy", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Lịch chiếu", exact: true }).click();
  await page.locator("[data-show]").first().click();
  await expect(
    page.getByRole("button", { name: "Ghế A1", exact: true }),
  ).toBeEnabled();
});
test("expired hold cannot confirm", async ({ page }) => {
  // Control the clock before app timers are registered, then wait until the
  // asynchronous IndexedDB hold has committed before advancing past expiry.
  await page.clock.install();
  await page.goto("./");
  await choose(page);
  await page.getByRole("button", { name: "Ghế A1", exact: true }).click();
  await page.getByRole("button", { name: "Giữ ghế & tiếp tục" }).click();
  await expect(page.locator("#countdown")).toBeVisible();
  await page.clock.fastForward(301000);
  await expect(page.locator("#countdown")).toHaveText("Đã hết hạn");
  await page.getByRole("checkbox").check();
  await expect(page.locator("#checkout")).toBeDisabled();
});
test("offline built assets: booking, simulated confirmation, QR and persistence", async ({
  page,
  context,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "bình minh",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  // All assets loaded; deny any subsequent network access.
  await context.setOffline(true);
  await choose(page);
  await page.getByRole("button", { name: "Ghế A1", exact: true }).click();
  await page.getByRole("button", { name: "Ghế D1 VIP", exact: true }).click();
  await page.getByRole("button", { name: "Giữ ghế & tiếp tục" }).click();
  await expect(page.locator("#checkout")).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Xác nhận thanh toán mô phỏng" })
    .click();
  await expect(
    page.getByText("Đã xác nhận · Mô phỏng", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(
    page.getByText("VÉ DEMO · KHÔNG VÀO RẠP", { exact: true }),
  ).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await page.getByRole("link", { name: "Vé của tôi", exact: true }).click();
  await expect(page.locator(".ticket")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("two tabs racing cannot reserve the same seat", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await Promise.all([page.goto("./"), second.goto("./")]);
  await Promise.all([choose(page), choose(second)]);
  await Promise.all([
    page.getByRole("button", { name: "Ghế A1", exact: true }).click(),
    second.getByRole("button", { name: "Ghế A1", exact: true }).click(),
  ]);
  await Promise.all([
    page.getByRole("button", { name: "Giữ ghế & tiếp tục" }).click(),
    second.getByRole("button", { name: "Giữ ghế & tiếp tục" }).click(),
  ]);
  await expect
    .poll(
      async () =>
        (await page.locator("#checkout").count()) +
        (await second.locator("#checkout").count()),
    )
    .toBe(1);
  const loser = (await page.locator("#checkout").count()) ? second : page;
  await expect(loser.getByRole("status")).toContainText("cửa sổ khác");
});
test("search empty state, admin add and escaping", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("searchbox").fill("không có phim");
  await expect(
    page.getByText("Không tìm thấy phim.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Quản trị demo" }).click();
  await page
    .getByLabel("Tên phim", { exact: true })
    .fill("<img src=x onerror=alert(1)>");
  await page.getByLabel("Thể loại", { exact: true }).fill("Phim mẫu");
  await page.getByRole("button", { name: "Thêm phim", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.getByRole("link", { name: "Khám phá", exact: true }).click();
  await page.getByRole("searchbox").fill("<img");
  await expect(page.locator(".movie-card h3")).toHaveText(
    "<img src=x onerror=alert(1)>",
  );
  expect(await page.locator(".movie-card img").count()).toBe(0);
});
