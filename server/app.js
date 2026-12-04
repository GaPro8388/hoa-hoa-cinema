import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHmac, timingSafeEqual } from "node:crypto";
import { resolve } from "node:path";
import { execute } from "../shared/commands.js";
import { activeBookings } from "../src/booking.js";

const equal = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export function createApp({
  store,
  secret,
  adminPassword,
  origins = [],
  secure = false,
  sameSite = "lax",
  serveStatic = true,
} = {}) {
  if (!store || !secret || secret.length < 32)
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  const app = express();
  app.disable("x-powered-by");
  app.use(
    helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }),
  );
  app.use(
    cors({
      origin: (origin, done) => done(null, !origin || origins.includes(origin)),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "24kb" }), cookieParser());
  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: "/api",
    maxAge: 7 * 86400000,
  };
  const sign = (value) =>
    createHmac("sha256", secret).update(value).digest("base64url");
  const token = (value) => `${value}.${sign(value)}`;
  function decode(value) {
    if (typeof value !== "string") return null;
    const pos = value.lastIndexOf("."),
      data = value.slice(0, pos),
      signature = value.slice(pos + 1);
    if (pos < 0 || !equal(sign(data), signature)) return null;
    const [id, expires] = data.split(":");
    return Number(expires) > Date.now() ? id : null;
  }
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    // Browser writes must come from an explicitly configured UI origin.
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("origin") &&
      !origins.includes(req.get("origin"))
    )
      return res.status(403).json({ error: "Nguồn yêu cầu không được phép." });
    next();
  });
  app.get("/api/health", (req, res) =>
    res.json({
      ok: true,
      project: "hoa-hoa-cinema-group7",
      frontend: "React",
      backend: "Node.js + Express",
      storage: store.kind,
      checkout: "simulated",
    }),
  );
  app.post("/api/session", (req, res) => {
    const owner =
      decode(req.cookies.hhc_guest) || randomBytes(24).toString("hex");
    res.cookie(
      "hhc_guest",
      token(`${owner}:${Date.now() + 7 * 86400000}`),
      cookieOptions,
    );
    res.json({ owner, admin: decode(req.cookies.hhc_admin) === "admin" });
  });
  app.use("/api", (req, res, next) => {
    req.owner = decode(req.cookies.hhc_guest);
    req.isAdmin = decode(req.cookies.hhc_admin) === "admin";
    if (!req.owner)
      return res
        .status(401)
        .json({ error: "Phiên đã hết hạn. Vui lòng tải lại trang." });
    next();
  });
  app.post(
    "/api/admin/login",
    rateLimit({
      windowMs: 15 * 60000,
      limit: 10,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
    (req, res) => {
      if (!adminPassword)
        return res
          .status(503)
          .json({ error: "Quản trị chưa được cấu hình trên máy chủ." });
      if (!equal(req.body?.password, adminPassword))
        return res.status(401).json({ error: "Mật khẩu quản trị không đúng." });
      res.cookie("hhc_admin", token(`admin:${Date.now() + 2 * 3600000}`), {
        ...cookieOptions,
        maxAge: 2 * 3600000,
      });
      res.json({ admin: true });
    },
  );
  app.post("/api/admin/logout", (req, res) => {
    res.clearCookie("hhc_admin", cookieOptions);
    res.json({ admin: false });
  });
  function snapshot(state, owner, admin) {
    return {
      ...state,
      movies: admin ? state.movies : state.movies.filter((m) => m.active),
      bookings: state.bookings.filter((b) => admin || b.owner === owner),
      favorites: [],
      preferences: {},
      occupied: activeBookings(state).map((b) => ({
        showId: b.showId,
        seats: b.seats,
      })),
      mode: "api",
      storage: store.kind,
    };
  }
  app.get("/api/state", async (req, res) =>
    res.json(
      await store.transaction((s) => snapshot(s, req.owner, req.isAdmin)),
    ),
  );
  app.get("/api/movies", async (req, res) =>
    res.json(await store.transaction((s) => s.movies.filter((m) => m.active))),
  );
  app.get("/api/shows", async (req, res) =>
    res.json(
      await store.transaction((s) =>
        s.shows.filter((s) => s.active && s.startsAt > Date.now()),
      ),
    ),
  );
  app.get("/api/bookings", async (req, res) =>
    res.json(
      await store.transaction((s) =>
        s.bookings.filter((b) => b.owner === req.owner),
      ),
    ),
  );
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 180,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  async function command(req, res, action, payload) {
    const result = await store.transaction((s) =>
      execute(s, action, payload, req.owner, req.isAdmin),
    );
    res.json(result);
  }
  app.post("/api/bookings/hold", (req, res) =>
    command(req, res, "hold", req.body),
  );
  app.put("/api/bookings/:id/combos", (req, res) =>
    command(req, res, "combos", { id: req.params.id, items: req.body.items }),
  );
  app.post("/api/bookings/:id/checkout", (req, res) =>
    command(req, res, "checkout", { ...req.body, id: req.params.id }),
  );
  app.post("/api/bookings/:id/cancel", (req, res) =>
    command(req, res, "cancel", { id: req.params.id }),
  );
  const adminOnly = (req, res, next) =>
    req.isAdmin
      ? next()
      : res.status(403).json({ error: "Bạn cần đăng nhập quản trị." });
  app.post("/api/admin/commands/:action", adminOnly, (req, res) =>
    command(req, res, `admin.${req.params.action}`, req.body),
  );
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Không tìm thấy API." }),
  );
  if (serveStatic) app.use("/hoa-hoa-cinema", express.static(resolve("dist")));
  app.get("/", (req, res) => res.redirect("/hoa-hoa-cinema/"));
  app.use((error, req, res, next) => {
    const status =
      error.type === "entity.too.large"
        ? 413
        : error instanceof SyntaxError
          ? 400
          : error.status ||
            (error.message?.match(
              /ghế|chỗ|suất|phim|combo|Thông tin|Thao tác|Số lượng|Giá|yêu cầu|phòng|Mã/i,
            )
              ? 400
              : 500);
    if (status === 500) console.error("API error:", error.message);
    res
      .status(status)
      .json({
        error:
          status === 500 ? "Máy chủ chưa thể xử lý yêu cầu." : error.message,
      });
  });
  return app;
}
