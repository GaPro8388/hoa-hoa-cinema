import { writeFile } from "node:fs/promises";
await writeFile(
  "dist/deployment.json",
  JSON.stringify(
    {
      project: "Hoà Hoà Cinema",
      group: 7,
      lead: "Phạm Phước Hòa",
      version: "3.0.0",
      source_commit: process.env.SOURCE_SHA || "local",
      frontend: "React.js",
      backend: "not connected in Pages offline build",
      mode: "offline",
      checkout: "simulated",
      published_at: new Date().toISOString(),
    },
    null,
    2,
  ),
);
