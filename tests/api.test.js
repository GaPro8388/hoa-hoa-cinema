import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.js";
import { createStore } from "../server/store.js";
import { seedCinema } from "../src/cinema-data.js";
const password = "test-only-admin-password",
  secret = "test-only-session-secret-minimum-32-characters";
function fixture(options = {}) {
  const store = createStore({ initial: seedCinema(), ...options });
  const app = createApp({
    store,
    secret,
    adminPassword: password,
    origins: ["http://localhost:5173"],
    serveStatic: false,
  });
  return { store, app, guest: request.agent(app) };
}
async function start(agent) {
  const r = await agent.post("/api/session").send({}).expect(200);
  return r.body.owner;
}
async function show(agent) {
  const r = await agent.get("/api/shows").expect(200);
  return r.body.find((s) => s.startsAt > Date.now() + 86400000);
}
function hold(agent, showId, seats = ["D1"], requestId = crypto.randomUUID()) {
  return agent.post("/api/bookings/hold").send({ showId, seats, requestId });
}

test("Express requires sessions, sets HttpOnly cookies and serves 35 movies", async () => {
  const { guest } = fixture();
  await guest.get("/api/state").expect(401);
  const r = await guest.post("/api/session").send({}).expect(200);
  assert.match(r.headers["set-cookie"][0], /HttpOnly/);
  assert.match(r.headers["set-cookie"][0], /SameSite=Lax/);
  const movies = await guest.get("/api/movies").expect(200);
  assert.equal(movies.body.length, 35);
  const health = await guest.get("/api/health").expect(200);
  assert.equal(health.body.backend, "Node.js + Express");
});
test("server canonical totals, failure/retry, idempotency and own booking reload", async () => {
  const { guest } = fixture();
  await start(guest);
  const s = await show(guest),
    id = crypto.randomUUID();
  const a = await hold(guest, s.id, ["A1", "D1"], id);
  assert.equal(a.status, 200);
  assert.equal(a.body.total, 205000);
  const retry = await hold(guest, s.id, ["A1", "D1"], id);
  assert.equal(retry.body.id, a.body.id);
  const b = await guest
    .put(`/api/bookings/${a.body.id}/combos`)
    .send({ items: [{ id: "duo", quantity: 1 }], total: 1, price: 1 })
    .expect(200);
  assert.equal(b.body.total, 334000);
  const path = `/api/bookings/${a.body.id}/checkout`;
  const failed = await guest
    .post(path)
    .send({ method: "momo", outcome: "failure" })
    .expect(200);
  assert.equal(failed.body.paymentFailed, true);
  const paid = await guest
    .post(path)
    .send({ method: "momo", outcome: "success", total: 0 })
    .expect(200);
  assert.equal(paid.body.total, 334000);
  assert.equal(paid.body.payment, "simulated");
  const second = await guest
    .post(path)
    .send({ method: "card", outcome: "success" })
    .expect(200);
  assert.equal(second.body.confirmedAt, paid.body.confirmedAt);
  assert.equal(second.body.attempts.length, 2);
  const list = await guest.get("/api/bookings").expect(200);
  assert.equal(list.body.length, 1);
});
test("different browser sessions race for one seat and cannot access each other bookings", async () => {
  const { app, guest } = fixture(),
    other = request.agent(app);
  await Promise.all([start(guest), start(other)]);
  const s = await show(guest);
  const results = await Promise.all([hold(guest, s.id), hold(other, s.id)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 400]);
  const winner = results[0].status === 200 ? guest : other,
    loser = winner === guest ? other : guest,
    id = results.find((r) => r.status === 200).body.id;
  const snapshot = await loser.get("/api/state").expect(200);
  assert.equal(snapshot.body.bookings.length, 0);
  assert.equal(
    snapshot.body.occupied.filter((b) => b.showId === s.id).length,
    1,
  );
  await loser
    .post(`/api/bookings/${id}/checkout`)
    .send({ method: "vnpay", outcome: "success" })
    .expect(400);
  await loser.post(`/api/bookings/${id}/cancel`).send({}).expect(400);
  await winner.post(`/api/bookings/${id}/cancel`).send({}).expect(200);
  await hold(loser, s.id).expect(200);
});
test("admin authorization enforced on server, login/logout and catalogue validation", async () => {
  const { guest } = fixture();
  await start(guest);
  const data = {
    title: "<img src=x onerror=alert(1)>",
    genre: "Phim mẫu",
    duration: 100,
    status: "soon",
    active: true,
    poster: "",
    description: "",
  };
  await guest.post("/api/admin/commands/movie").send(data).expect(403);
  await guest.post("/api/admin/login").send({ password: "wrong" }).expect(401);
  await guest.post("/api/admin/login").send({ password }).expect(200);
  const added = await guest
    .post("/api/admin/commands/movie")
    .send(data)
    .expect(200);
  assert.equal(added.body.title, data.title);
  await guest
    .post("/api/admin/commands/movie")
    .send({ ...data, poster: "javascript:alert(1)" })
    .expect(400);
  await guest
    .post("/api/admin/commands/combo")
    .send({ id: "duo", price: 139000, active: true })
    .expect(200);
  await guest.post("/api/admin/logout").send({}).expect(200);
  await guest
    .post("/api/admin/commands/room.toggle")
    .send({ id: "riverside-1" })
    .expect(403);
});
test("expired holds reject checkout using server clock and release inventory", async () => {
  const initial = seedCinema(),
    s = initial.shows.find((s) => s.startsAt > Date.now() + 86400000);
  const { store, guest } = fixture({ initial });
  const owner = await start(guest);
  await store.transaction((state) => {
    state.bookings.push({
      id: "expired",
      requestId: "expired",
      owner,
      showId: s.id,
      seats: ["A1"],
      status: "held",
      expiresAt: Date.now() - 1,
      items: [],
      snapshot: {},
    });
  });
  await guest
    .post("/api/bookings/expired/checkout")
    .send({ method: "vnpay", outcome: "success" })
    .expect(400);
  await guest
    .put("/api/bookings/expired/combos")
    .send({ items: [] })
    .expect(400);
  await hold(guest, s.id, ["A1"]).expect(200);
});
test("malformed input, foreign browser origins and tampered session cookies rejected", async () => {
  const { app, guest } = fixture();
  await start(guest);
  const s = await show(guest);
  await guest
    .post("/api/bookings/hold")
    .set("Origin", "https://untrusted.example")
    .send({ showId: s.id, seats: ["A1"], requestId: "csrf" })
    .expect(403);
  await guest
    .post("/api/bookings/hold")
    .send({ showId: s.id, seats: ["A1"], requestId: { bad: true } })
    .expect(400);
  await guest
    .post("/api/bookings/hold")
    .send({ showId: s.id, seats: ["A1", "A1"], requestId: "duplicate" })
    .expect(400);
  await request(app)
    .get("/api/state")
    .set("Cookie", "hhc_guest=forged.signature")
    .expect(401);
  await guest
    .post("/api/admin/login")
    .send({ password: { bad: true } })
    .expect(401);
});
test("server file persistence survives a fresh app/store without trusting browser state", async () => {
  const directory = await mkdtemp(join(tmpdir(), "hhc-express-"));
  try {
    const file = join(directory, "cinema.json"),
      f = fixture({ file });
    await start(f.guest);
    const s = await show(f.guest),
      held = await hold(f.guest, s.id, ["A1"]);
    assert.equal(held.status, 200);
    await f.store.close();
    const store = createStore({ file }),
      state = await store.transaction();
    assert.equal(state.bookings[0].id, held.body.id);
    await store.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
