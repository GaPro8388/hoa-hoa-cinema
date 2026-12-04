import { randomId } from "./id.js";
import {
  holdBooking,
  updateCombos,
  checkoutBooking,
  cancelBooking,
  setShow,
} from "../src/booking.js";

const text = (v, max) =>
  typeof v === "string" && v.trim().length <= max ? v.trim() : "";
const validImage = (v) =>
  !v ||
  /^https:\/\//.test(v) ||
  /^\/hoa-hoa-cinema\/media\/[a-f0-9]{16}\.jpg$/.test(v);
export function execute(state, action, payload, owner, admin = false) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    throw new Error("Thông tin yêu cầu không hợp lệ.");
  if (action.startsWith("admin.") && !admin)
    throw Object.assign(new Error("Bạn cần đăng nhập quản trị."), {
      status: 403,
    });
  switch (action) {
    case "hold": {
      if (
        typeof payload.requestId !== "string" ||
        !/^[A-Za-z0-9_-]{1,80}$/.test(payload.requestId) ||
        typeof payload.showId !== "string" ||
        !Array.isArray(payload.seats) ||
        payload.seats.some((s) => typeof s !== "string")
      )
        throw new Error("Thông tin giữ chỗ không hợp lệ.");
      return holdBooking(state, {
        showId: payload.showId,
        seats: payload.seats,
        requestId: payload.requestId,
        owner,
      });
    }
    case "combos":
      return updateCombos(state, payload.id, owner, payload.items);
    case "checkout":
      return checkoutBooking(state, payload.id, owner, {
        method: payload.method,
        outcome: payload.outcome,
      });
    case "cancel":
      return cancelBooking(state, payload.id, owner);
    case "admin.cancel": {
      const b = state.bookings.find((b) => b.id === payload.id);
      if (!b) throw new Error("Không tìm thấy đặt chỗ.");
      return cancelBooking(state, b.id, b.owner);
    }
    case "admin.movie": {
      const old = state.movies.find((m) => m.id === payload.id);
      if (payload.id && !old) throw new Error("Không tìm thấy phim.");
      const title = text(payload.title, 100),
        genre = text(payload.genre, 60),
        description = text(payload.description, 600),
        poster = text(payload.poster, 1000);
      if (
        !title ||
        !genre ||
        !Number.isInteger(payload.duration) ||
        payload.duration < 1 ||
        payload.duration > 220 ||
        !validImage(poster) ||
        !["now", "soon"].includes(payload.status)
      )
        throw new Error("Thông tin phim không hợp lệ; ảnh phải dùng HTTPS.");
      const m = {
        ...(old || {
          id: randomId(),
          originalTitle: title,
          year: new Date().getFullYear(),
          rating: "P",
          director: "Nhập trong demo",
          cast: [],
          trailer: "",
          trailerId: "",
          source: "",
          backdropType: "poster-crop",
        }),
        title,
        genre,
        duration: payload.duration,
        description,
        poster: old && poster === old.posterSource ? old.poster : poster,
        posterSource: poster,
        backdrop: old?.backdrop || poster,
        status: payload.status,
        active: payload.active === true,
      };
      if (old) state.movies[state.movies.indexOf(old)] = m;
      else state.movies.push(m);
      return m;
    }
    case "admin.show":
      return setShow(state, {
        id: randomId(),
        movieId: payload.movieId,
        roomId: payload.roomId,
        startsAt: payload.startsAt,
        price: payload.price,
        active: true,
        format: "2D LASER",
        language: "Phụ đề tiếng Việt",
      });
    case "admin.show.toggle": {
      const s = state.shows.find((s) => s.id === payload.id);
      if (!s) throw new Error("Không tìm thấy suất chiếu.");
      if (s.active) s.active = false;
      else setShow(state, { ...s, active: true });
      return s;
    }
    case "admin.room.toggle": {
      const r = state.rooms.find((r) => r.id === payload.id);
      if (!r) throw new Error("Không tìm thấy phòng.");
      r.active = !r.active;
      return r;
    }
    case "admin.combo": {
      const c = state.combos.find((c) => c.id === payload.id);
      if (
        !c ||
        !Number.isInteger(payload.price) ||
        payload.price < 1000 ||
        payload.price > 1000000
      )
        throw new Error("Giá combo không hợp lệ.");
      c.price = payload.price;
      c.active = payload.active === true;
      return c;
    }
    default:
      throw new Error("Thao tác không hợp lệ.");
  }
}
