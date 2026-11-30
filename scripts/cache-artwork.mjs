import { catalog } from "../src/catalog.js";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
await mkdir("public/media", { recursive: true });
const urls = [
  ...new Set(catalog.flatMap((m) => [m.posterSource, m.backdropSource])),
];
const manifest = {};
for (let i = 0; i < urls.length; i += 5)
  await Promise.all(
    urls.slice(i, i + 5).map(async (url) => {
      const name = `${createHash("sha256").update(url).digest("hex").slice(0, 16)}.jpg`;
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.startsWith("image/")
      )
        throw new Error("Invalid image response");
      const data = Buffer.from(await response.arrayBuffer());
      if (data.length < 1000 || data.length > 3000000)
        throw new Error("Image outside accepted bounds");
      await writeFile(`public/media/${name}`, data);
      manifest[url] = `media/${name}`;
    }),
  );
await writeFile(
  "src/artwork-manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
await writeFile(
  "public/media/sources.json",
  JSON.stringify(
    catalog.map((m) => ({
      film: m.originalTitle,
      tmdb: m.source,
      poster: { url: m.posterSource, file: manifest[m.posterSource] },
      background: {
        url: m.backdropSource,
        file: manifest[m.backdropSource],
        type: m.backdropType,
      },
      notice: m.artworkCredit,
    })),
    null,
    2,
  ) + "\n",
);
console.log(
  `Cached ${urls.length} artwork files for ${catalog.length} real films. Credits: public/media/sources.json`,
);
