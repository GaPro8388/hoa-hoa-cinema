import { test } from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { seedCinema } from "../src/cinema-data.js";
import { catalog } from "../src/catalog.js";
import {
  seatsFor,
  ticketPrice,
  holdBooking,
  updateCombos,
  checkoutBooking,
  cancelBooking,
  setShow,
  HOLD_MS,
} from "../src/booking.js";
const now = Date.parse("2026-11-30T01:00:00Z");
const setup = () => {
  const s = seedCinema(now);
  return { s, show: s.shows.find((x) => x.startsAt > now) };
};
const hold = (s, show, extra = {}) =>
  holdBooking(
    s,
    {
      showId: show.id,
      seats: ["A1", "D1"],
      owner: "alice",
      requestId: "req-1",
      ...extra,
    },
    now,
  );
test("catalog contains at least 30 real, unique films with local artwork and valid trailer IDs", async () => {
  assert.ok(catalog.length >= 30);
  assert.equal(new Set(catalog.map((m) => m.tmdbId)).size, catalog.length);
  for (const m of catalog) {
    assert.ok(
      m.year >= 1900 &&
        m.duration > 0 &&
        m.description &&
        m.director &&
        m.cast.length,
    );
    assert.match(m.trailerId, /^[A-Za-z0-9_-]{11}$/);
    assert.match(m.source, /^https:\/\/www.themoviedb.org\/movie\/\d+$/);
    for (const src of [m.poster, m.backdrop]) {
      assert.match(src, /^\/hoa-hoa-cinema\/media\/\w+\.jpg$/);
      await access(
        new URL(
          `../public/${src.split("/hoa-hoa-cinema/")[1]}`,
          import.meta.url,
        ),
      );
    }
  }
});
test("12 rooms have 80 uniquely numbered seats, including VIP and couple rows", () => {
  const { s } = setup();
  assert.equal(s.rooms.length, 12);
  const seats = seatsFor(s.rooms[0]);
  assert.equal(seats.length, 80);
  assert.equal(new Set(seats.map((x) => x.id)).size, 80);
  assert.equal(seats.filter((x) => x.type === "vip").length, 30);
  assert.equal(seats.filter((x) => x.type === "couple").length, 10);
});
test("ticket plus combo totals use catalog prices and retain snapshots after price edits", () => {
  const { s, show } = setup();
  const room = s.rooms.find((r) => r.id === show.roomId);
  assert.equal(ticketPrice(show, room, ["A1", "D1", "H1"]), 330000);
  const b = hold(s, show);
  updateCombos(s, b.id, "alice", [{ id: "duo", quantity: 2 }], now);
  assert.equal(b.ticketTotal, 205000);
  assert.equal(b.comboTotal, 258000);
  assert.equal(b.total, 463000);
  s.combos.find((c) => c.id === "duo").price = 1;
  assert.equal(b.items[0].price, 129000);
  assert.equal(b.total, 463000);
});
test("negative, duplicate, excessive and disabled combos are rejected", () => {
  const { s, show } = setup();
  const b = hold(s, show);
  for (const quantity of [-1, 6, 1.5])
    assert.throws(
      () => updateCombos(s, b.id, "alice", [{ id: "duo", quantity }], now),
      /Số lượng/,
    );
  assert.throws(
    () =>
      updateCombos(
        s,
        b.id,
        "alice",
        [
          { id: "duo", quantity: 1 },
          { id: "duo", quantity: 1 },
        ],
        now,
      ),
    /không hợp lệ/,
  );
  s.combos[0].active = false;
  assert.throws(
    () => updateCombos(s, b.id, "alice", [{ id: "solo", quantity: 1 }], now),
    /Số lượng/,
  );
});
test("failed simulated payment preserves hold; retry confirms once; foreign owner rejected", () => {
  const { s, show } = setup();
  const b = hold(s, show);
  assert.throws(
    () => checkoutBooking(s, b.id, "bob", {}, now),
    /Không tìm thấy/,
  );
  assert.ok(
    checkoutBooking(
      s,
      b.id,
      "alice",
      { method: "momo", outcome: "failure" },
      now,
    ).paymentFailed,
  );
  assert.equal(b.status, "held");
  assert.equal(b.attempts.length, 1);
  checkoutBooking(s, b.id, "alice", { method: "card" }, now);
  assert.equal(b.status, "confirmed");
  assert.equal(b.payment, "simulated");
  assert.equal(b.paymentMethod, "card");
  checkoutBooking(s, b.id, "alice", {}, now);
  assert.equal(b.attempts.length, 2);
});
test("expiry, seat conflict, cancellation and closed room are enforced", () => {
  const { s, show } = setup();
  const b = hold(s, show);
  assert.throws(
    () => hold(s, show, { owner: "bob", requestId: "other" }),
    /cửa sổ khác/,
  );
  assert.throws(
    () => updateCombos(s, b.id, "alice", [], now + HOLD_MS),
    /hết hạn/,
  );
  assert.throws(
    () => checkoutBooking(s, b.id, "alice", {}, now + HOLD_MS),
    /hết hạn/,
  );
  cancelBooking(s, b.id, "alice");
  const next = hold(s, show, { owner: "bob", requestId: "other" });
  s.rooms.find((r) => r.id === show.roomId).active = false;
  assert.throws(() => checkoutBooking(s, next.id, "bob", {}, now), /tạm đóng/);
});
test("no overlapping seeded sessions including 20 minutes cleanup", () => {
  const { s } = setup();
  for (const room of s.rooms) {
    const shows = s.shows
      .filter((x) => x.roomId === room.id)
      .sort((a, b) => a.startsAt - b.startsAt);
    for (let i = 1; i < shows.length; i++) {
      const previous = shows[i - 1],
        m = s.movies.find((m) => m.id === previous.movieId);
      assert.ok(
        previous.startsAt + (m.duration + 20) * 60000 <= shows[i].startsAt,
      );
    }
  }
});
test("admin rejects overlapping showtimes", () => {
  const s = seedCinema(),
    show = s.shows.find((s) => s.startsAt > Date.now());
  assert.throws(
    () =>
      setShow(s, { ...show, id: "overlap", startsAt: show.startsAt + 60000 }),
    /trùng/,
  );
});
