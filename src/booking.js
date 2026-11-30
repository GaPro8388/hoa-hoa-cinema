import { money, HOLD_MS } from "./domain.js";
export { money, HOLD_MS };
export function seatsFor(room) {
  return Array.from({ length: room.rows || 8 }, (_, i) =>
    String.fromCharCode(65 + i),
  ).flatMap((row) =>
    Array.from({ length: room.columns }, (_, i) => ({
      id: `${row}${i + 1}`,
      row,
      number: i + 1,
      type: ["D", "E", "F"].includes(row)
        ? "vip"
        : row === "H"
          ? "couple"
          : "standard",
    })),
  );
}
export function ticketPrice(show, room, seatIds) {
  const seats = seatsFor(room);
  return seatIds.reduce((total, id) => {
    const seat = seats.find((x) => x.id === id);
    if (!seat) throw new Error("Ghế không hợp lệ.");
    return (
      total +
      show.price +
      (seat.type === "vip" ? 25000 : seat.type === "couple" ? 35000 : 0)
    );
  }, 0);
}
export function activeBookings(state, now = Date.now()) {
  return state.bookings.filter(
    (b) =>
      b.status === "confirmed" || (b.status === "held" && b.expiresAt > now),
  );
}
export function comboPrice(state, items) {
  if (
    !Array.isArray(items) ||
    new Set(items.map((x) => x.id)).size !== items.length
  )
    throw new Error("Combo không hợp lệ.");
  return items.reduce((sum, item) => {
    const combo = state.combos.find(
      (c) => c.id === item.id && c.active !== false,
    );
    if (
      !combo ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 0 ||
      item.quantity > 5
    )
      throw new Error("Số lượng combo phải từ 0 đến 5.");
    return sum + combo.price * item.quantity;
  }, 0);
}
export function holdBooking(
  state,
  { showId, seats, owner, requestId },
  now = Date.now(),
) {
  if (
    !owner ||
    !requestId ||
    !Array.isArray(seats) ||
    seats.length < 1 ||
    seats.length > 8 ||
    new Set(seats).size !== seats.length
  )
    throw new Error("Vui lòng chọn từ 1 đến 8 ghế khác nhau.");
  const old = state.bookings.find(
    (b) => b.owner === owner && b.requestId === requestId,
  );
  if (old) {
    if (
      old.showId !== showId ||
      [...old.seats].sort().join() !== [...seats].sort().join()
    )
      throw new Error("Mã yêu cầu đã dùng cho đặt chỗ khác.");
    return old;
  }
  const show = state.shows.find((s) => s.id === showId && s.active),
    movie = show && state.movies.find((m) => m.id === show.movieId && m.active);
  const room =
    show && state.rooms.find((r) => r.id === show.roomId && r.active);
  if (!show || !movie || !room || show.startsAt <= now)
    throw new Error("Suất chiếu đã bắt đầu hoặc đang đóng bán.");
  const occupied = activeBookings(state, now)
    .filter((b) => b.showId === showId)
    .flatMap((b) => b.seats);
  if (seats.some((id) => occupied.includes(id)))
    throw new Error("Một ghế vừa được giữ ở cửa sổ khác. Vui lòng chọn lại.");
  const total = ticketPrice(show, room, seats);
  const b = {
    id: `HHC-${requestId}`,
    requestId,
    owner,
    showId,
    seats: [...seats].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    ),
    ticketTotal: total,
    comboTotal: 0,
    total,
    items: [],
    status: "held",
    expiresAt: now + HOLD_MS,
    createdAt: now,
    attempts: [],
    snapshot: {
      movie: movie.title,
      poster: movie.poster,
      room: room.name,
      cinemaId: room.cinemaId,
      startsAt: show.startsAt,
      format: show.format,
      language: show.language,
    },
  };
  state.bookings.push(b);
  return b;
}
function ownedHold(state, id, owner, now) {
  const b = state.bookings.find((x) => x.id === id && x.owner === owner);
  if (!b) throw new Error("Không tìm thấy đặt chỗ của bạn.");
  if (b.status !== "held" || b.expiresAt <= now)
    throw new Error("Giữ chỗ đã hết hạn. Vui lòng chọn ghế lại.");
  return b;
}
export function updateCombos(state, id, owner, items, now = Date.now()) {
  const b = ownedHold(state, id, owner, now);
  const total = comboPrice(state, items);
  b.items = items
    .filter((x) => x.quantity > 0)
    .map((x) => {
      const c = state.combos.find((c) => c.id === x.id);
      return { id: c.id, name: c.name, price: c.price, quantity: x.quantity };
    });
  b.comboTotal = total;
  b.total = b.ticketTotal + total;
  return b;
}
export function checkoutBooking(
  state,
  id,
  owner,
  { method = "vnpay", outcome = "success" } = {},
  now = Date.now(),
) {
  const previous = state.bookings.find((b) => b.id === id && b.owner === owner);
  if (previous?.status === "confirmed") return previous;
  const b = ownedHold(state, id, owner, now),
    show = state.shows.find((s) => s.id === b.showId && s.active);
  if (!show || show.startsAt <= now) throw new Error("Suất chiếu đã đóng bán.");
  if (
    !state.movies.find((m) => m.id === show.movieId)?.active ||
    !state.rooms.find((r) => r.id === show.roomId)?.active
  )
    throw new Error("Phim hoặc phòng chiếu đang tạm đóng.");
  if (
    !["vnpay", "momo", "card"].includes(method) ||
    !["success", "failure"].includes(outcome)
  )
    throw new Error("Kịch bản thanh toán không hợp lệ.");
  b.attempts.push({ at: now, method, outcome });
  if (outcome === "failure") return { ...b, paymentFailed: true };
  b.status = "confirmed";
  b.confirmedAt = now;
  b.payment = "simulated";
  b.paymentMethod = method;
  return b;
}
export function cancelBooking(state, id, owner) {
  const b = state.bookings.find((b) => b.id === id && b.owner === owner);
  if (!b || b.status !== "held")
    throw new Error("Chỉ có thể hủy giữ chỗ của bạn đang chờ.");
  b.status = "cancelled";
  return b;
}
export function setShow(state, show) {
  const movie = state.movies.find((m) => m.id === show.movieId),
    room = state.rooms.find((r) => r.id === show.roomId);
  if (
    !movie ||
    !room ||
    !Number.isFinite(show.startsAt) ||
    show.startsAt <= Date.now() ||
    !Number.isInteger(show.price) ||
    show.price < 1000 ||
    show.price > 1000000
  )
    throw new Error("Thông tin suất chiếu không hợp lệ.");
  if (
    state.shows.some(
      (s) =>
        s.id !== show.id &&
        s.active &&
        s.roomId === show.roomId &&
        show.startsAt <
          s.startsAt +
            (state.movies.find((m) => m.id === s.movieId).duration + 20) *
              60000 &&
        show.startsAt + (movie.duration + 20) * 60000 > s.startsAt,
    )
  )
    throw new Error("Lịch phòng bị trùng, đã tính 20 phút dọn phòng.");
  const index = state.shows.findIndex((s) => s.id === show.id);
  if (index >= 0) state.shows[index] = show;
  else state.shows.push(show);
}
