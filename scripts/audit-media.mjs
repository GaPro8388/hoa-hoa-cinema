import { catalog } from "../src/catalog.js";
import { writeFile, mkdir } from "node:fs/promises";
const checks = [];
for (let i = 0; i < catalog.length; i += 5)
  await Promise.all(
    catalog.slice(i, i + 5).map(async (m) => {
      const result = { id: m.id, title: m.originalTitle };
      for (const key of ["poster", "backdrop"]) {
        try {
          const r = await fetch(m[`${key}Source`], {
            method: "HEAD",
            signal: AbortSignal.timeout(20000),
          });
          result[key] = { ok: r.ok, status: r.status };
        } catch (e) {
          result[key] = { ok: false, error: e.cause?.code || e.message };
        }
      }
      try {
        const r = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(m.trailer)}&format=json`,
          { signal: AbortSignal.timeout(15000) },
        );
        const v = await r.json();
        result.trailer = { ok: r.ok, title: v.title, author: v.author_name };
      } catch (e) {
        result.trailer = { ok: false, error: e.cause?.code || e.message };
      }
      checks.push(result);
      console.log(JSON.stringify(result));
    }),
  );
await mkdir("test-results", { recursive: true });
await writeFile(
  "test-results/media-audit.json",
  JSON.stringify(checks, null, 2),
);
if (checks.some((x) => !x.poster.ok || !x.backdrop.ok || !x.trailer.ok)) process.exitCode = 1;
