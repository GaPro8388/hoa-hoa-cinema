import QRCode from "qrcode";
import "./style.css";
import { transact, ownerId } from "./store.js";
import {
  activeBookings,
  holdBooking,
  checkoutBooking,
  cancelBooking,
  seatsFor,
  priceFor,
  money,
} from "./domain.js";

const app = document.querySelector("#app");
const date = (value) =>
  new Date(value).toLocaleDateString("vi-VN", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
const time = (value) =>
  new Date(value).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let state,
  owner,
  view = "home",
  selectedMovie = "m1",
  selectedShow,
  selectedSeats = [],
  currentBooking,
  notice = "";
let filter = "",
  genreFilter = "",
  chosenDay = "",
  busy = false;
const icon =
  '<span class="brand-icon" aria-hidden="true">H<span>H</span></span>';
function movieBy(id) {
  return state.movies.find((m) => m.id === id);
}
function showBy(id) {
  return state.shows.find((s) => s.id === id);
}
function poster(movie, hero = false) {
  return `<div class="art ${movie.art} ${hero ? "hero-art" : ""}" role="img" aria-label="Minh họa gốc: ${escape(movie.title)}"><i class="orb"></i><i class="land"></i><i class="land second"></i><span class="art-caption">HOÀ HOÀ ORIGINAL<br><strong>${escape(movie.title)}</strong><small>${escape(movie.tagline)}</small></span></div>`;
}
function shell(body) {
  app.innerHTML = `<a class="skip" href="#main">Đến nội dung</a><header><a href="#home" class="brand" aria-label="Hoà Hoà Cinema, trang chủ">${icon}<span>HOÀ HOÀ<small>C I N E M A</small></span></a><nav aria-label="Điều hướng chính">${[
    ["home", "Khám phá"],
    ["schedule", "Lịch chiếu"],
    ["tickets", "Vé của tôi"],
    ["admin", "Quản trị demo"],
  ]
    .map(
      ([id, label]) =>
        `<a href="#${id}" ${view === id ? 'aria-current="page"' : ""}>${label}</a>`,
    )
    .join(
      "",
    )}</nav><span class="header-label">NHÓM 7 · ĐỒ ÁN WEB</span></header><div class="demo-bar"><span class="demo-tag">DEMO</span> Thanh toán mô phỏng · Không thu tiền · Dữ liệu lưu trên trình duyệt</div><main id="main">${body}</main><footer><a class="brand" href="#home">${icon}<span>HOÀ HOÀ<small>C I N E M A</small></span></a><p>Một chỗ ngồi. Ngàn cảm xúc.</p><div>Đồ án Nhóm 7 · Chủ nhiệm: <strong>Phạm Phước Hòa</strong><br>Thành viên: Phạm Tuấn Anh · Phim và rạp đều là dữ liệu minh họa.</div></footer><div id="notice" role="status" aria-live="polite" ${notice ? "" : "hidden"}>${escape(notice)}</div>`;
}
function moviesGrid() {
  const movies = state.movies.filter(
    (m) =>
      m.title
        .toLocaleLowerCase("vi")
        .includes(filter.toLocaleLowerCase("vi")) &&
      (!genreFilter || m.genre.includes(genreFilter)),
  );
  return movies.length
    ? movies
        .map(
          (m) =>
            `<article class="movie-card"><button class="poster-button" data-movie="${m.id}" aria-label="Chọn phim ${escape(m.title)}">${poster(m)}<span class="age">${escape(m.rating)}</span><span class="poster-cta">Xem suất chiếu</span></button><div class="movie-meta">${escape(m.genre)} <span>${m.duration} phút</span></div><h3>${escape(m.title)}</h3><button class="text-button" data-movie="${m.id}">Đặt vé</button></article>`,
        )
        .join("")
    : '<p class="empty">Không tìm thấy phim. Thử tên hoặc thể loại khác.</p>';
}
function renderHome() {
  const movie = movieBy("m1");
  shell(
    `<section class="hero"><div class="hero-copy"><div class="eyebrow">TRẢI NGHIỆM ĐIỆN ẢNH THEO CÁCH CỦA BẠN</div><div class="feature-label">PHIM NỔI BẬT <span>01 / 04</span></div><h1>Phía sau<br><em>bình minh.</em></h1><p>Một hành trình vượt qua chân trời.<br>Một câu chuyện chờ bạn khám phá.</p><div class="hero-meta"><span>T13</span> 128 phút <b>·</b> Khoa học viễn tưởng</div><button class="primary" data-movie="m1">Chọn suất chiếu</button><a class="quiet-link" href="#schedule">Khám phá lịch chiếu</a></div>${poster(movie, true)}<span class="hero-note">ĐIỆN ẢNH LÀ MỘT CUỘC HẸN.</span></section><section class="catalog section"><div class="section-top"><div><div class="eyebrow">HÔM NAY, BẠN MUỐN XEM GÌ?</div><h2>Đang chiếu<span class="accent">.</span></h2></div><span class="muted">04 câu chuyện · Vô vàn cảm xúc</span></div><div class="filters"><label class="search">Tìm phim<input id="search" type="search" placeholder="Nhập tên phim…" value="${escape(filter)}"></label><label>Thể loại<select id="genre"><option value="">Tất cả thể loại</option>${["Phiêu lưu", "Tình cảm", "Hoạt hình", "Bí ẩn"].map((g) => `<option ${genreFilter === g ? "selected" : ""}>${g}</option>`).join("")}</select></label></div><div class="movie-grid" id="movie-grid">${moviesGrid()}</div></section><section class="experience"><div><div class="eyebrow">HẸN BẠN TẠI HOÀ HOÀ</div><h2>Tắt màn hình nhỏ.<br>Bật cảm xúc lớn.</h2></div><div class="experience-items"><p><strong>01</strong><span>Hình ảnh sắc nét<small>Không gian chiếu Laser minh họa</small></span></p><p><strong>02</strong><span>Chọn đúng chỗ bạn thích<small>Sơ đồ ghế trực quan, dễ sử dụng</small></span></p><p><strong>03</strong><span>Vé luôn trong tầm tay<small>Vé QR demo ngay trên trình duyệt</small></span></p></div></section>`,
  );
}
function renderSchedule() {
  const movie = movieBy(selectedMovie) || state.movies[0];
  const shows = state.shows.filter(
    (s) => s.movieId === movie.id && s.active && s.startsAt > Date.now(),
  );
  const days = [...new Set(shows.map((s) => date(s.startsAt)))];
  if (!days.includes(chosenDay)) chosenDay = days[0];
  shell(
    `<section class="section"><div class="eyebrow">LÊN LỊCH CHO MỘT BUỔI PHIM</div><h1 class="page-title">Chọn suất chiếu<span class="accent">.</span></h1><div class="movie-tabs" aria-label="Chọn phim">${state.movies.map((m) => `<button data-select-movie="${m.id}" class="${m.id === movie.id ? "selected" : ""}" aria-pressed="${m.id === movie.id}">${escape(m.title)}</button>`).join("")}</div><div class="schedule-layout"><div class="schedule-poster">${poster(movie)}<span class="pill">${escape(movie.rating)} · ${movie.duration} phút</span></div><div><h2>${escape(movie.title)}</h2><p class="muted">${escape(movie.genre)}</p><p class="description">${escape(movie.description)}</p><div class="day-tabs">${days.map((d) => `<button data-day="${escape(d)}" class="${d === chosenDay ? "selected" : ""}" aria-pressed="${d === chosenDay}">${d}</button>`).join("")}</div><h3>Hoà Hoà Cinema · Rạp mô phỏng</h3><p class="muted">2D · Phụ đề tiếng Việt</p><div class="showtimes">${
      shows
        .filter((s) => date(s.startsAt) === chosenDay)
        .map(
          (s) =>
            `<button data-show="${s.id}"><strong>${time(s.startsAt)}</strong><span>${escape(state.rooms.find((r) => r.id === s.roomId).name)}</span><small>Từ ${money(s.price)}</small></button>`,
        )
        .join("") || "<p>Chưa có suất chiếu đang mở.</p>"
    }</div></div></div></section>`,
  );
}
function renderSeats() {
  const show = showBy(selectedShow),
    movie = movieBy(show.movieId),
    room = state.rooms.find((r) => r.id === show.roomId);
  const occupied = activeBookings(state, Date.now())
    .filter((b) => b.showId === show.id)
    .flatMap((b) => b.seats);
  selectedSeats = selectedSeats.filter((s) => !occupied.includes(s));
  shell(
    `<section class="section"><a class="quiet-link" href="#schedule">Trở về lịch chiếu</a><div class="booking-heading"><div><div class="eyebrow">CHỌN MỘT CHỖ CHO CẢM XÚC CỦA BẠN</div><h1 class="page-title">${escape(movie.title)}</h1><p class="muted">${date(show.startsAt)} · ${time(show.startsAt)} · ${escape(room.name)}</p></div><span class="pill">Bước 1 / 3 · Chọn ghế</span></div><div class="booking-layout"><div class="seat-panel"><div class="screen">MÀN HÌNH</div><div class="seat-grid" role="group" aria-label="Sơ đồ ghế">${seatsFor(
      room,
    )
      .map(
        (s) =>
          `<button class="seat ${s.vip ? "vip" : ""} ${selectedSeats.includes(s.id) ? "selected" : ""}" data-seat="${s.id}" ${occupied.includes(s.id) ? "disabled" : ""} aria-label="Ghế ${s.id}${s.vip ? " VIP" : ""}${occupied.includes(s.id) ? ", đã được giữ hoặc đặt" : ""}" aria-pressed="${selectedSeats.includes(s.id)}">${s.id}</button>`,
      )
      .join(
        "",
      )}</div><div class="legend"><span><i></i>Ghế thường</span><span><i class="vip"></i>VIP +20.000đ</span><span><i class="selected"></i>Đang chọn</span><span><i class="taken"></i>Đã giữ / đặt</span></div><p class="muted">Chọn tối đa 8 ghế. Giữ chỗ trong 5 phút sau khi tiếp tục.</p></div><aside class="summary"><div class="eyebrow">BUỔI PHIM CỦA BẠN</div><h2>${escape(movie.title)}</h2><p>${date(show.startsAt)} · ${time(show.startsAt)}</p><p>${escape(room.name)}</p><hr><span class="muted">Ghế đã chọn</span><p id="selected-seats">${selectedSeats.join(", ") || "Chưa chọn ghế"}</p><div class="total"><span>Tổng cộng</span><strong id="total">${money(priceFor(show, room, selectedSeats))}</strong></div><button id="hold" class="primary wide" ${selectedSeats.length ? "" : "disabled"}>Giữ ghế & tiếp tục</button><small>Giá minh họa · Không thu tiền thật</small></aside></div></section>`,
  );
}
function renderCheckout() {
  const b = state.bookings.find(
    (b) => b.id === currentBooking && b.owner === owner,
  );
  if (!b) {
    view = "tickets";
    return render();
  }
  const show = showBy(b.showId),
    movie = movieBy(show.movieId);
  shell(
    `<section class="section checkout"><span class="pill">Bước 2 / 3 · Xác nhận</span><h1 class="page-title">Sẵn sàng cho buổi phim?</h1><div class="simulation-note"><strong>THANH TOÁN MÔ PHỎNG</strong><p>Không nhập thông tin thẻ, không chuyển khoản. Thao tác này chỉ tạo vé demo, không có giá trị vào rạp.</p></div><div class="summary"><h2>${escape(movie.title)}</h2><p>${date(show.startsAt)} · ${time(show.startsAt)}</p><p>Ghế: <strong>${b.seats.join(", ")}</strong></p><div class="total"><span>Tổng mô phỏng</span><strong>${money(b.total)}</strong></div><p>Thời gian giữ ghế còn: <strong id="countdown"></strong></p><label class="check"><input id="consent" type="checkbox"> Tôi hiểu đây là thanh toán mô phỏng và vé demo.</label><button class="primary wide" id="checkout" disabled>Xác nhận thanh toán mô phỏng</button><button class="text-button" id="cancel">Hủy giữ chỗ</button></div></section>`,
  );
  updateCountdown();
}
function updateCountdown() {
  const el = document.querySelector("#countdown");
  if (!el) return;
  const b = state.bookings.find((b) => b.id === currentBooking);
  const remaining = Math.max(0, Math.ceil((b.expiresAt - Date.now()) / 1000));
  el.textContent = remaining
    ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`
    : "Đã hết hạn";
  if (!remaining) document.querySelector("#checkout").disabled = true;
}
function renderTickets() {
  const bookings = state.bookings
    .filter((b) => b.owner === owner)
    .slice()
    .reverse();
  shell(
    `<section class="section"><div class="eyebrow">NHỮNG CUỘC HẸN CỦA BẠN</div><h1 class="page-title">Vé của tôi<span class="accent">.</span></h1><p class="muted">Vé demo của phiên trình duyệt này. Không có giá trị thanh toán hoặc vào rạp.</p><div class="tickets">${
      bookings
        .map((b) => {
          const show = showBy(b.showId),
            movie = movieBy(show.movieId);
          const status =
            b.status === "held" && b.expiresAt <= Date.now()
              ? "expired"
              : b.status;
          return `<article class="ticket"><div><span class="pill">${{ confirmed: "Đã xác nhận · Mô phỏng", held: "Đang giữ chỗ", cancelled: "Đã hủy", expired: "Hết hạn" }[status]}</span><h2>${escape(movie.title)}</h2><p>${date(show.startsAt)} · ${time(show.startsAt)} · ${escape(state.rooms.find((r) => r.id === show.roomId).name)}</p><p>Ghế <strong>${b.seats.join(", ")}</strong> · ${money(b.total)}</p><small class="ticket-id">${escape(b.id)}</small>${status === "held" ? `<button class="primary" data-resume="${escape(b.id)}">Tiếp tục xác nhận</button>` : ""}</div>${status === "confirmed" ? `<div class="qr"><canvas data-qr="${escape(b.id)}" aria-label="Mã QR vé demo"></canvas><small>VÉ DEMO · KHÔNG VÀO RẠP</small></div>` : ""}</article>`;
        })
        .join("") ||
      '<div class="empty"><h2>Bạn chưa có cuộc hẹn nào.</h2><p>Chọn một câu chuyện và một chỗ ngồi yêu thích.</p><a class="primary" href="#schedule">Xem lịch chiếu</a></div>'
    }</div></section>`,
  );
  document
    .querySelectorAll("[data-qr]")
    .forEach((canvas) =>
      QRCode.toCanvas(
        canvas,
        JSON.stringify({ type: "HHC_DEMO_ONLY", id: canvas.dataset.qr }),
        { width: 156, margin: 2 },
      ).catch(() =>
        toast("Không thể vẽ QR. Mã vé dạng chữ vẫn sử dụng được trong demo."),
      ),
    );
}
function renderAdmin() {
  const confirmed = state.bookings.filter((b) => b.status === "confirmed");
  shell(
    `<section class="section"><div class="eyebrow">KHÔNG GIAN THỰC HÀNH · NHÓM 7</div><h1 class="page-title">Quản trị demo<span class="accent">.</span></h1><p class="simulation-note">Khu vực công khai để thực hành trên dữ liệu trình duyệt. Đây không phải cơ chế phân quyền quản trị thật. Supabase chưa được kết nối.</p><div class="stats"><article><span>Phim trong thư viện</span><strong>${state.movies.length}</strong></article><article><span>Vé đã mô phỏng</span><strong>${confirmed.reduce((s, b) => s + b.seats.length, 0)}</strong></article><article><span>Doanh thu mô phỏng</span><strong>${money(confirmed.reduce((s, b) => s + b.total, 0))}</strong></article></div><div class="admin-grid"><form id="movie-form" class="summary"><h2>Thêm phim mẫu</h2><label>Tên phim<input name="title" required maxlength="80"></label><label>Thể loại<input name="genre" required maxlength="80"></label><label>Thời lượng (phút)<input name="duration" type="number" min="1" max="400" required value="100"></label><button class="primary">Thêm phim</button></form><div class="summary"><h2>Phòng chiếu</h2>${state.rooms.map((r) => `<p>${escape(r.name)} · ${seatsFor(r).length} ghế</p>`).join("")}<form id="room-form"><label>Tên phòng mới<input name="name" required maxlength="60"></label><button class="secondary">Thêm phòng mẫu 48 ghế</button></form></div><form id="show-form" class="summary"><h2>Thêm lịch chiếu</h2><label>Phim<select name="movie">${state.movies.map((m) => `<option value="${m.id}">${escape(m.title)}</option>`).join("")}</select></label><label>Phòng<select name="room">${state.rooms.map((r) => `<option value="${r.id}">${escape(r.name)}</option>`).join("")}</select></label><label>Ngày giờ<input type="datetime-local" name="start" required></label><label>Giá ghế thường (đ)<input type="number" name="price" min="1000" max="1000000" step="1000" required value="75000"></label><button class="primary">Thêm suất chiếu</button></form></div><h2>Suất chiếu đang bán</h2><div class="table-wrap"><table><thead><tr><th>Phim</th><th>Phòng</th><th>Ngày giờ</th><th>Giá</th><th>Trạng thái</th></tr></thead><tbody>${state.shows
      .filter((s) => s.startsAt > Date.now())
      .map(
        (s) =>
          `<tr><td>${escape(movieBy(s.movieId).title)}</td><td>${escape(state.rooms.find((r) => r.id === s.roomId).name)}</td><td>${date(s.startsAt)} ${time(s.startsAt)}</td><td>${money(s.price)}</td><td><button class="text-button" data-toggle="${s.id}" aria-label="${s.active ? "Đóng" : "Mở"} suất ${escape(movieBy(s.movieId).title)} ${time(s.startsAt)}">${s.active ? "Đóng bán" : "Mở bán"}</button></td></tr>`,
      )
      .join("")}</tbody></table></div></section>`,
  );
}
function render() {
  (
    ({
      home: renderHome,
      schedule: renderSchedule,
      seats: renderSeats,
      checkout: renderCheckout,
      tickets: renderTickets,
      admin: renderAdmin,
    })[view] || renderHome
  )();
}
function toast(message) {
  notice = message;
  const el = document.querySelector("#notice");
  if (el) {
    el.textContent = message;
    el.hidden = false;
  }
}
async function refresh() {
  state = await transact();
}
function navigate(next) {
  view = next;
  notice = "";
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  document.querySelector("h1")?.setAttribute("tabindex", "-1");
  document.querySelector("h1")?.focus({ preventScroll: true });
}
async function action(work) {
  if (busy) return;
  busy = true;
  try {
    await work();
  } catch (error) {
    await refresh();
    render();
    toast(error.message);
  } finally {
    busy = false;
  }
}
window.addEventListener("hashchange", () =>
  action(async () => {
    await refresh();
    navigate(location.hash.slice(1) || "home");
  }),
);
app.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    filter = e.target.value;
    document.querySelector("#movie-grid").innerHTML = moviesGrid();
  }
  if (e.target.id === "consent")
    document.querySelector("#checkout").disabled =
      !e.target.checked ||
      state.bookings.find((b) => b.id === currentBooking).expiresAt <=
        Date.now();
});
app.addEventListener("change", (e) => {
  if (e.target.id === "genre") {
    genreFilter = e.target.value;
    document.querySelector("#movie-grid").innerHTML = moviesGrid();
  }
});
app.addEventListener("click", (e) =>
  action(async () => {
    const link = e.target.closest('a[href^="#"]');
    if (
      link &&
      ["home", "schedule", "tickets", "admin"].includes(link.hash.slice(1))
    ) {
      e.preventDefault();
      history.pushState(null, "", link.hash);
      await refresh();
      navigate(link.hash.slice(1));
      return;
    }
    const target = e.target.closest("button");
    if (!target) return;
    if (target.dataset.movie) {
      selectedMovie = target.dataset.movie;
      chosenDay = "";
      navigate("schedule");
    }
    if (target.dataset.selectMovie) {
      selectedMovie = target.dataset.selectMovie;
      chosenDay = "";
      renderSchedule();
    }
    if (target.dataset.day) {
      chosenDay = target.dataset.day;
      renderSchedule();
    }
    if (target.dataset.show) {
      await refresh();
      selectedShow = target.dataset.show;
      selectedSeats = [];
      navigate("seats");
    }
    if (target.dataset.seat) {
      const seat = target.dataset.seat;
      if (!selectedSeats.includes(seat) && selectedSeats.length >= 8)
        return toast("Bạn có thể chọn tối đa 8 ghế.");
      selectedSeats = selectedSeats.includes(seat)
        ? selectedSeats.filter((s) => s !== seat)
        : [...selectedSeats, seat];
      renderSeats();
    }
    if (target.id === "hold") {
      const booking = await transact((s) =>
        holdBooking(s, {
          showId: selectedShow,
          seats: selectedSeats,
          owner,
          requestId: crypto.randomUUID(),
        }),
      );
      currentBooking = booking.id;
      await refresh();
      navigate("checkout");
    }
    if (target.id === "checkout") {
      if (!document.querySelector("#consent").checked) return;
      await transact((s) => checkoutBooking(s, currentBooking, owner));
      await refresh();
      navigate("tickets");
      toast("Đã tạo vé demo. Không có khoản tiền nào được thu.");
    }
    if (target.id === "cancel") {
      await transact((s) => cancelBooking(s, currentBooking, owner));
      await refresh();
      navigate("tickets");
    }
    if (target.dataset.resume) {
      currentBooking = target.dataset.resume;
      await refresh();
      navigate("checkout");
    }
    if (target.dataset.toggle) {
      await transact((s) => {
        const show = s.shows.find((x) => x.id === target.dataset.toggle);
        show.active = !show.active;
      });
      await refresh();
      renderAdmin();
    }
  }),
);
app.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target,
    data = new FormData(form);
  action(async () => {
    if (form.id === "movie-form")
      await transact((s) => {
        const title = data.get("title").trim(),
          genre = data.get("genre").trim(),
          duration = Number(data.get("duration"));
        if (
          !title ||
          !genre ||
          !Number.isInteger(duration) ||
          duration < 1 ||
          duration > 400
        )
          throw new Error("Thông tin phim không hợp lệ.");
        s.movies.push({
          id: crypto.randomUUID(),
          title,
          genre,
          duration,
          rating: "P",
          art: "sunrise",
          tagline: "Câu chuyện mới của bạn.",
          description: "Phim mẫu được thêm trong quản trị demo.",
        });
      });
    if (form.id === "room-form")
      await transact((s) => {
        const name = data.get("name").trim();
        if (!name) throw new Error("Nhập tên phòng.");
        s.rooms.push({ id: crypto.randomUUID(), name, columns: 8 });
      });
    if (form.id === "show-form")
      await transact((s) => {
        const startsAt = new Date(data.get("start")).getTime(),
          price = Number(data.get("price"));
        if (
          !Number.isFinite(startsAt) ||
          startsAt <= Date.now() ||
          !Number.isInteger(price) ||
          price < 1000 ||
          price > 1000000
        )
          throw new Error(
            "Ngày chiếu phải ở tương lai và giá từ 1.000đ đến 1.000.000đ.",
          );
        const movie = s.movies.find((m) => m.id === data.get("movie"));
        if (
          s.shows.some(
            (x) =>
              x.roomId === data.get("room") &&
              x.active &&
              startsAt <
                x.startsAt +
                  (s.movies.find((m) => m.id === x.movieId).duration + 20) *
                    60000 &&
              startsAt + (movie.duration + 20) * 60000 > x.startsAt,
          )
        )
          throw new Error("Lịch phòng bị trùng, bao gồm 20 phút dọn phòng.");
        s.shows.push({
          id: crypto.randomUUID(),
          movieId: movie.id,
          roomId: data.get("room"),
          startsAt,
          price,
          active: true,
        });
      });
    await refresh();
    renderAdmin();
    toast("Đã lưu dữ liệu mẫu trên trình duyệt.");
  });
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden)
    action(async () => {
      await refresh();
      if (view === "seats" || view === "tickets" || view === "checkout")
        render();
    });
});
setInterval(updateCountdown, 1000);
async function start() {
  try {
    owner = ownerId();
    await refresh();
    view = ["schedule", "tickets", "admin"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "home";
    render();
  } catch (error) {
    app.textContent = `Không thể khởi động demo: ${error.message}`;
  }
}
start();
