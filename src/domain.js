export const HOLD_MS = 5 * 60 * 1000;
export const money = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount,
  );
export function seatsFor(room) {
  return ["A", "B", "C", "D", "E", "F"].flatMap((row) =>
    Array.from({ length: room.columns }, (_, i) => ({
      id: `${row}${i + 1}`,
      vip: ["D", "E"].includes(row),
    })),
  );
}
export function priceFor(show, room, seatIds) {
  const seats = seatsFor(room);
  return seatIds.reduce((sum, id) => {
    const seat = seats.find((s) => s.id === id);
    if (!seat) throw new Error("Ghế không hợp lệ.");
    return sum + show.price + (seat.vip ? 20000 : 0);
  }, 0);
}
export function activeBookings(state, now) {
  return state.bookings.filter(
    (b) =>
      b.status === "confirmed" || (b.status === "held" && b.expiresAt > now),
  );
}
export function holdBooking(
  state,
  { showId, seats, owner, requestId },
  now = Date.now(),
) {
  const previous = state.bookings.find(
    (b) => b.requestId === requestId && b.owner === owner,
  );
  if (previous) {
    if (
      previous.showId !== showId ||
      !Array.isArray(seats) ||
      [...previous.seats].sort().join(",") !== [...seats].sort().join(",")
    )
      throw new Error("Mã yêu cầu đã dùng cho một đặt chỗ khác.");
    return previous;
  }
  const show = state.shows.find((s) => s.id === showId && s.active);
  if (!show || show.startsAt <= now)
    throw new Error("Suất chiếu đã bắt đầu hoặc không còn mở bán.");
  if (
    !owner ||
    !requestId ||
    !Array.isArray(seats) ||
    seats.length < 1 ||
    seats.length > 8 ||
    new Set(seats).size !== seats.length
  )
    throw new Error("Vui lòng chọn từ 1 đến 8 ghế khác nhau.");
  const room = state.rooms.find((r) => r.id === show.roomId);
  const total = priceFor(show, room, seats);
  const occupied = activeBookings(state, now)
    .filter((b) => b.showId === showId)
    .flatMap((b) => b.seats);
  if (seats.some((id) => occupied.includes(id)))
    throw new Error("Một ghế vừa được giữ ở cửa sổ khác. Vui lòng chọn lại.");
  const booking = {
    id: `DEMO-${requestId}`,
    requestId,
    owner,
    showId,
    seats: [...seats].sort(),
    total,
    status: "held",
    expiresAt: now + HOLD_MS,
    createdAt: now,
  };
  state.bookings.push(booking);
  return booking;
}
export function checkoutBooking(state, id, owner, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === id && b.owner === owner);
  if (!booking) throw new Error("Không tìm thấy đặt chỗ của bạn.");
  if (booking.status === "confirmed") return booking;
  if (booking.status !== "held" || booking.expiresAt <= now)
    throw new Error("Giữ chỗ đã hết hạn. Vui lòng chọn ghế lại.");
  const show = state.shows.find((s) => s.id === booking.showId);
  if (!show?.active || show.startsAt <= now)
    throw new Error("Suất chiếu đã đóng.");
  booking.status = "confirmed";
  booking.confirmedAt = now;
  booking.payment = "simulated";
  return booking;
}
export function cancelBooking(state, id, owner) {
  const booking = state.bookings.find((b) => b.id === id && b.owner === owner);
  if (!booking || booking.status !== "held")
    throw new Error("Chỉ có thể hủy giữ chỗ đang chờ.");
  booking.status = "cancelled";
}
