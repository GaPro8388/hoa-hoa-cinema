import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch();
const results = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await context.newPage();
  for (const route of [
    "home",
    "movies",
    "schedule",
    "cinemas",
    "tickets",
    "about",
    "guide",
    "admin",
  ]) {
    await page.goto(
      `http://127.0.0.1:${process.env.PREVIEW_PORT || 4173}/hoa-hoa-cinema/#${route}`,
    );
    await page.locator("#content h1").waitFor();
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const violations = r.violations
      .filter((v) => ["serious", "critical"].includes(v.impact))
      .map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      }));
    results.push({ route, violations });
    console.log(JSON.stringify({ route, violations }));
  }
} finally {
  await browser.close();
  await mkdir("test-results", { recursive: true });
  await writeFile(
    "test-results/accessibility.json",
    JSON.stringify(results, null, 2),
  );
}
if (results.some((r) => r.violations.length)) process.exitCode = 1;
