import { test } from "node:test";
import assert from "node:assert/strict";
import { seed } from "../src/data.js";
import {
  holdBooking,
  checkoutBooking,
  cancelBooking,
  HOLD_MS,
  priceFor,
} from "../src/domain.js";
const now = Date.parse("2026-11-30T10:00:00Z");
const request = (s, overrides = {}) => ({
  showId: s.shows[0].id,
  seats: ["A1"],
  owner: "alice",
  requestId: "one",
  ...overrides,
});
test("retry key must match original show and seats", () => {
  const s = seed(now),
    first = holdBooking(s, request(s), now);
  assert.equal(holdBooking(s, request(s), now).id, first.id);
  assert.throws(
    () => holdBooking(s, request(s, { seats: ["A2"] }), now),
    /đặt chỗ khác/,
  );
});
test("synthetic room schedules include cleanup gaps", () => {
  const s = seed(now);
  for (const room of s.rooms) {
    const shows = s.shows
      .filter((x) => x.roomId === room.id)
      .sort((a, b) => a.startsAt - b.startsAt);
    for (let i = 1; i < shows.length; i++) {
      const movie = s.movies.find((m) => m.id === shows[i - 1].movieId);
      assert.ok(
        shows[i - 1].startsAt + (movie.duration + 20) * 60000 <=
          shows[i].startsAt,
      );
    }
  }
});
test("server-style calculation charges VIP surcharge and rejects unknown seats", () => {
  const s = seed(now);
  assert.equal(priceFor(s.shows[0], s.rooms[0], ["A1", "D1"]), 170000);
  assert.throws(
    () => priceFor(s.shows[0], s.rooms[0], ["Z99"]),
    /không hợp lệ/,
  );
});
test("hold prevents duplicates, caps quantity, and conflicts across owners", () => {
  const s = seed(now);
  holdBooking(s, request(s), now);
  assert.throws(
    () => holdBooking(s, request(s, { owner: "bob", requestId: "two" }), now),
    /cửa sổ khác/,
  );
  assert.throws(
    () =>
      holdBooking(
        s,
        request(s, { seats: ["A2", "A2"], requestId: "two" }),
        now,
      ),
    /khác nhau/,
  );
  assert.throws(
    () =>
      holdBooking(
        s,
        request(s, {
          seats: ["A2", "A3", "A4", "A5", "A6", "A7", "A8", "B1", "B2"],
          requestId: "two",
        }),
        now,
      ),
    /1 đến 8/,
  );
});
test("expired hold releases seat and cannot checkout; exact deadline expires", () => {
  const s = seed(now),
    b = holdBooking(s, request(s), now);
  assert.throws(
    () => checkoutBooking(s, b.id, "alice", now + HOLD_MS),
    /hết hạn/,
  );
  assert.ok(
    holdBooking(
      s,
      request(s, { owner: "bob", requestId: "two" }),
      now + HOLD_MS,
    ),
  );
});
test("checkout is idempotent and only owner can confirm/cancel", () => {
  const s = seed(now),
    b = holdBooking(s, request(s), now);
  assert.throws(() => checkoutBooking(s, b.id, "bob", now), /Không tìm thấy/);
  checkoutBooking(s, b.id, "alice", now);
  checkoutBooking(s, b.id, "alice", now);
  assert.equal(s.bookings.length, 1);
  assert.equal(b.payment, "simulated");
  assert.throws(() => cancelBooking(s, b.id, "alice"), /Chỉ có thể/);
});
test("cancel frees seat; disabled and started shows reject booking", () => {
  const s = seed(now),
    b = holdBooking(s, request(s), now);
  cancelBooking(s, b.id, "alice");
  holdBooking(s, request(s, { owner: "bob", requestId: "two" }), now);
  s.shows[0].active = false;
  assert.throws(
    () =>
      holdBooking(s, request(s, { requestId: "three", seats: ["A3"] }), now),
    /không còn mở bán/,
  );
  s.shows[0].active = true;
  assert.throws(
    () =>
      holdBooking(
        s,
        request(s, { requestId: "three", seats: ["A3"] }),
        s.shows[0].startsAt,
      ),
    /đã bắt đầu/,
  );
});
