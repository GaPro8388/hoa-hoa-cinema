import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { createStore } from "./store.js";
import { createApp } from "./app.js";
process.env.TZ = "Asia/Ho_Chi_Minh";
const production = process.env.NODE_ENV === "production";
if (production && !process.env.SESSION_SECRET)
  throw new Error("Set SESSION_SECRET for production.");
if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 12)
  throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
const port = Number(process.env.PORT || 3001);
const store = createStore({
  file: process.env.DATA_FILE || resolve("server/data/cinema.json"),
  databaseUrl: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true",
});
const origins = (
  process.env.FRONTEND_ORIGINS ||
  `http://localhost:5173,http://127.0.0.1:5173,http://localhost:${port},http://127.0.0.1:${port}`
)
  .split(",")
  .map((s) => s.trim());
const app = createApp({
  store,
  secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
  adminPassword: process.env.ADMIN_PASSWORD,
  origins,
  secure: production,
  sameSite: process.env.COOKIE_SAMESITE || "lax",
});
const server = app.listen(port, "0.0.0.0", () =>
  console.log(
    `Hoà Hoà Cinema Express: http://localhost:${port}/hoa-hoa-cinema/ (${store.kind})`,
  ),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(async () => {
      await store.close();
      process.exit(0);
    });
    server.closeAllConnections();
    setTimeout(() => process.exit(0), 3000).unref();
  });
