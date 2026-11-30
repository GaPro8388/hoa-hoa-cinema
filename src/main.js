import QRCode from "qrcode";
import "./premium.css";
import { transact, ownerId } from "./cinema-store.js";
import { cinemas, screeningDays } from "./cinema-data.js";
import {
  seatsFor,
  ticketPrice,
  activeBookings,
  holdBooking,
  updateCombos,
  checkoutBooking,
  cancelBooking,
  setShow,
  money,
} from "./booking.js";
import {
  esc,
  icon,
  safeImage,
  date,
  time,
  dateShort,
  dayKey,
  statusOf,
  statusText,
  snackArt,
} from "./ui-helpers.js";
import {
  logo,
  header,
  footer,
  filmCard,
  steps,
  bookingSummary,
  comboCard,
  ticketCard,
} from "./components.js";
const app = document.querySelector("#app");
let state,
  owner,
  busy = false,
  route = "home",
  routeId = "",
  params = new URLSearchParams(),
  timer,
  toastTimer;
const ui = {
  hero: 1,
  query: "",
  genre: "",
  collection: "all",
  sort: "featured",
  seats: [],
  seatShow: null,
  comboDraft: {},
  bookingId: null,
  day: "",
  cinema: "all",
  movie: "",
  admin: "overview",
  adminSearch: "",
};
const movieBy = (id) => state.movies.find((m) => m.id === id),
  showBy = (id) => state.shows.find((s) => s.id === id),
  roomBy = (id) => state.rooms.find((r) => r.id === id),
  bookingBy = (id) =>
    state.bookings.find((b) => b.id === id && b.owner === owner);
const card = (m) => filmCard(m, { favorite: state.favorites.includes(m.id) });
const featured = () => state.movies.filter((m) => m.active).slice(0, 4);
function toast(message, type = "info") {
  const el = document.querySelector("#toast");
  if (!el) return;
  el.textContent = message;
  el.className = `toast ${type}`;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 6500);
}
async function refresh() {
  state = await transact();
}
async function work(task) {
  if (busy) return;
  busy = true;
  app.setAttribute("aria-busy", "true");
  try {
    await task();
  } catch (e) {
    await refresh();
    render();
    toast(e.message, "error");
  } finally {
    busy = false;
    app.removeAttribute("aria-busy");
  }
}
function parseRoute() {
  const [path, query = ""] = location.hash.slice(1).split("?");
  [route = "home", routeId = ""] = path.split("/");
  route = route || "home";
  params = new URLSearchParams(query);
}
function go(hash) {
  if (location.hash === `#${hash}`) {
    parseRoute();
    render();
  } else location.hash = hash;
}
function shell(content, { booking = false, admin = false } = {}) {
  document.body.className = `page-${route}${booking ? " booking-page" : ""}${admin ? " admin-page" : ""}`;
  app.innerHTML = `${header(route)}<main id="content">${content}</main>${footer()}<div class="toast" id="toast" role="status" aria-live="polite" hidden></div><dialog id="modal" aria-label="Nội dung chi tiết"></dialog>`;
  bindMediaFallback();
  updateCountdown();
  renderQr();
}
function bindMediaFallback() {
  document.querySelectorAll("img").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        img.classList.add("image-unavailable");
        img.closest(".poster-wrap")?.classList.add("image-failed");
      },
      { once: true },
    );
  });
}
function countLabel() {
  const n = filteredMovies().length;
  return `${n} phim trong bộ sưu tập`;
}
function filteredMovies() {
  const q = ui.query
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  let list = state.movies.filter(
    (m) =>
      m.active &&
      `${m.title} ${m.originalTitle} ${m.director}`
        .toLocaleLowerCase("vi")
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .includes(q) &&
      (!ui.genre || m.genre === ui.genre) &&
      (ui.collection === "all" ||
        (ui.collection === "favorites" && state.favorites.includes(m.id)) ||
        m.status === ui.collection),
  );
  if (ui.sort === "year") list.sort((a, b) => b.year - a.year);
  if (ui.sort === "name")
    list.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  if (ui.sort === "duration") list.sort((a, b) => a.duration - b.duration);
  return list;
}
function empty(
  title,
  description,
  action = "Xem thư viện phim",
  href = "#movies",
) {
  return `<div class="empty-state">${icon("film", 40)}<h2>${esc(title)}</h2><p>${esc(description)}</p>${action ? `<a class="button" href="${href}">${esc(action)}</a>` : ""}</div>`;
}
function home() {
  if (!featured().length) {
    shell(
      `<section class="section-width booking-section">${empty("Thư viện đang được cập nhật", "Vui lòng quay lại sau hoặc mở Dashboard demo để hiển thị phim.", "Dashboard demo", "#admin")}</section>`,
    );
    return;
  }
  const m = featured()[ui.hero % featured().length];
  shell(
    `<section class="hero" aria-label="Phim nổi bật"><img class="hero-image" src="${safeImage(m.backdrop)}" alt="Cảnh minh họa ${esc(m.originalTitle)}" fetchpriority="high" decoding="async"><div class="hero-vignette"></div><div class="hero-content"><span class="hero-kicker"><i></i> HOÀ HOÀ SPOTLIGHT</span><div class="hero-tag">MÀN ẢNH LỚN. CẢM XÚC THẬT.</div><h1>${esc(m.originalTitle)}</h1><p class="hero-local-title">${esc(m.title)}</p><div class="hero-meta"><span class="age-inline">${esc(m.rating)}</span><span>${m.year}</span><span>${m.duration} phút</span><span>${esc(m.genre)}</span><span class="format-badge">4K LASER</span></div><p class="hero-description">${esc(m.description)}</p><div class="hero-buttons"><a class="button" href="#schedule?movie=${m.id}">${icon("ticket")} Đặt vé ngay</a><button class="button glass" data-trailer="${m.id}">${icon("play")} Xem trailer</button></div><p class="hero-demo">SUẤT CHIẾU MÔ PHỎNG · KHÔNG THU TIỀN THẬT</p></div><div class="hero-bottom"><div class="hero-pagination">${featured()
      .map(
        (x, i) =>
          `<button data-hero="${i}" class="${ui.hero === i ? "active" : ""}" aria-label="Phim nổi bật ${i + 1}: ${esc(x.originalTitle)}" aria-pressed="${ui.hero === i}"><span></span></button>`,
      )
      .join(
        "",
      )}<span>${String(ui.hero + 1).padStart(2, "0")} / 04</span></div><a href="#movie/${m.id}" class="hero-detail">Khám phá câu chuyện ${icon("plus", 17)}</a></div></section><section class="quick-book section-width" aria-label="Đặt vé nhanh"><div class="quick-title">${icon("ticket", 28)}<div><small>CHỈ VÀI THAO TÁC</small><strong>Hẹn một buổi phim</strong></div></div><form id="quick-book"><label>Chọn phim<select name="movie" required><option value="">Bạn muốn xem gì?</option>${state.movies
      .filter((m) => m.active && m.status === "now")
      .map((m) => `<option value="${m.id}">${esc(m.title)}</option>`)
      .join(
        "",
      )}</select></label><label>Chọn rạp<select name="cinema"><option value="all">Tất cả rạp Hoà Hoà</option>${cinemas.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}</select></label><button class="button" type="submit">Tìm suất chiếu</button></form></section><section class="section section-width"><div class="section-heading"><div><span class="eyebrow">MỘT CHỖ NGỒI, NGÀN CẢM XÚC</span><h2>Điện ảnh đang chờ bạn<span>.</span></h2></div><a href="#movies" class="section-link">Tất cả ${state.movies.filter((m) => m.active).length} phim ${icon("plus", 17)}</a></div><div class="collection-tabs" role="group" aria-label="Bộ sưu tập trang chủ"><a class="active" href="#movies?collection=now">Đang mở suất demo</a><a href="#movies?collection=soon">Sắp mở suất demo</a></div><div class="film-grid home-grid">${state.movies
      .filter((m) => m.active && m.status === "now")
      .slice(0, 12)
      .map(card)
      .join(
        "",
      )}</div></section><section class="editorial section-width"><div class="editorial-image"><img src="${safeImage(movieBy("tmdb-438631")?.backdrop)}" alt="Thế giới điện ảnh Dune" loading="lazy"></div><div class="editorial-copy"><span class="eyebrow">HOÀ HOÀ SELECT</span><h2>Có những câu chuyện<br>cần một <em>màn ảnh lớn.</em></h2><p>Từ những thiên hà xa xôi đến những xúc cảm gần gũi. Tìm bộ phim dành cho riêng bạn trong tuyển chọn của Hoà Hoà.</p><a class="button outline" href="#movies?genre=${encodeURIComponent("Khoa học viễn tưởng")}">Khám phá tuyển phim</a></div></section><section class="section section-width"><div class="section-heading"><div><span class="eyebrow">ĐIỆN ẢNH CHO MỌI CẢM XÚC</span><h2>Một chút kỳ diệu<span>.</span></h2></div><a class="section-link" href="#movies?genre=${encodeURIComponent("Hoạt hình")}">Xem bộ sưu tập ${icon("plus", 17)}</a></div><div class="film-grid">${state.movies
      .filter((m) => m.active && m.genre === "Hoạt hình")
      .slice(0, 6)
      .map(card)
      .join(
        "",
      )}</div></section><section class="experience section-width"><div><span class="eyebrow">TRẢI NGHIỆM HOÀ HOÀ</span><h2>Cuộc hẹn bắt đầu<br>từ những điều tinh tế.</h2><a class="text-link" href="#cinemas">Khám phá không gian rạp</a></div><div class="experience-grid"><article>${icon("film", 28)}<h3>Đắm chìm trong khung hình</h3><p>Không gian Laser và âm thanh đa chiều trong mô hình rạp của Hoà Hoà.</p></article><article>${icon("bag", 28)}<h3>Thêm vị ngon cho buổi phim</h3><p>Combo bắp nước dành cho một mình, hai người hay cả gia đình.</p></article><article>${icon("ticket", 28)}<h3>Chỗ ngồi luôn sẵn trong tay</h3><p>Chọn ghế trực quan, lưu vé QR và mở lại bất cứ lúc nào trên thiết bị.</p></article></div></section><section class="closing-note section-width"><span class="eyebrow">CHÚNG MÌNH HẸN NHAU Ở RẠP.</span><h2>Màn hình tắt.<br><em>Cảm xúc còn ở lại.</em></h2><a class="button" href="#schedule">Chọn buổi phim của bạn</a></section>`,
  );
}
function movies() {
  shell(
    `<section class="page-intro section-width"><span class="eyebrow">THE HOÀ HOÀ COLLECTION</span><h1>Mỗi bộ phim.<br><em>Một thế giới.</em></h1><p>Khám phá ${state.movies.filter((m) => m.active).length} câu chuyện có thật trong lịch sử điện ảnh. Lịch chiếu trên website là mô phỏng.</p></section><section class="section-width catalog-section"><div class="catalog-controls"><div class="collection-tabs">${[
      ["all", "Tất cả phim"],
      ["now", "Đang mở suất"],
      ["soon", "Sắp mở suất"],
      ["favorites", "Đã lưu"],
    ]
      .map(
        ([key, text]) =>
          `<button data-collection="${key}" class="${ui.collection === key ? "active" : ""}" aria-pressed="${ui.collection === key}">${text}</button>`,
      )
      .join(
        "",
      )}</div><div class="catalog-fields"><label class="input-icon">${icon("search")}<input type="search" id="catalog-search" aria-label="Tìm tên phim hoặc đạo diễn" placeholder="Tên phim, đạo diễn…" value="${esc(ui.query)}"></label><label><span class="sr-only">Thể loại</span><select id="genre"><option value="">Mọi thể loại</option>${[...new Set(state.movies.map((m) => m.genre))].map((g) => `<option ${ui.genre === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></label><label><span class="sr-only">Sắp xếp phim</span><select id="sort">${[
      ["featured", "Tuyển chọn"],
      ["year", "Năm mới nhất"],
      ["name", "Tên A–Z"],
      ["duration", "Thời lượng tăng dần"],
    ]
      .map(
        ([key, name]) =>
          `<option value="${key}" ${ui.sort === key ? "selected" : ""}>${name}</option>`,
      )
      .join(
        "",
      )}</select></label></div></div><div class="results-meta"><span id="result-count">${countLabel()}</span><button class="text-link" data-clear-filters>Xóa bộ lọc</button></div><div class="film-grid" id="catalog-grid">${filteredMovies().map(card).join("") || empty("Chưa tìm thấy câu chuyện phù hợp", "Thử tên phim khác hoặc xóa bộ lọc.", "Xem tất cả phim", "#movies")}</div></section>`,
  );
}
function movie() {
  const m = movieBy(routeId);
  if (!m?.active) return notFound();
  const saved = state.favorites.includes(m.id);
  shell(
    `<section class="detail-hero"><img class="detail-backdrop" src="${safeImage(m.backdrop)}" alt="Minh họa ${esc(m.originalTitle)}"><div class="detail-gradient"></div><div class="detail-content section-width"><img class="detail-poster" src="${safeImage(m.poster)}" alt="Poster ${esc(m.originalTitle)}" width="500" height="750"><div class="detail-copy"><a class="breadcrumb" href="#movies">Thư viện phim / ${esc(m.genre)}</a><span class="eyebrow">HOÀ HOÀ CINEMA PRESENTS</span><h1>${esc(m.title)}</h1><p class="detail-original">${esc(m.originalTitle)}</p><div class="hero-meta"><span class="age-inline">${esc(m.rating)}</span><span>${m.year}</span><span>${m.duration} phút</span><span>${esc(m.genre)}</span></div><p>${esc(m.description)}</p><div class="hero-buttons">${m.status === "now" ? `<a class="button" href="#schedule?movie=${m.id}">${icon("ticket")} Chọn suất chiếu</a>` : `<button class="button" data-favorite="${m.id}">${icon("heart")} ${saved ? "Đã lưu phim" : "Lưu để xem sau"}</button>`}<button class="button glass" data-trailer="${m.id}">${icon("play")} Xem trailer</button><button class="icon-button favorite-detail ${saved ? "is-favorite" : ""}" data-favorite="${m.id}" aria-label="${saved ? "Bỏ lưu" : "Lưu"} phim" aria-pressed="${saved}">${icon("heart")}</button></div></div></div></section><section class="section-width film-information"><div><h2>Câu chuyện phía sau khung hình</h2><p>${esc(m.description)}</p><p class="muted">Phim được tuyển chọn cho thư viện mô phỏng. Độ tuổi hiển thị là hướng dẫn minh họa, không phải xác nhận phân loại phát hành tại Việt Nam.</p><a class="text-link" href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">Xem thông tin trên TMDB</a></div><dl><div><dt>Đạo diễn</dt><dd>${esc(m.director)}</dd></div><div><dt>Diễn viên</dt><dd>${m.cast.map(esc).join(" · ")}</dd></div><div><dt>Năm phát hành</dt><dd>${m.year}</dd></div><div><dt>Phiên bản mô phỏng</dt><dd>2D Laser · Phụ đề tiếng Việt</dd></div></dl></section><section class="section section-width"><div class="section-heading"><div><span class="eyebrow">CÙNG MỘT MẠCH CẢM XÚC</span><h2>Có thể bạn sẽ thích<span>.</span></h2></div></div><div class="film-grid">${state.movies
      .filter((x) => x.id !== m.id && x.active && x.genre === m.genre)
      .slice(0, 6)
      .map(card)
      .join("")}</div></section>`,
  );
}
function schedule() {
  const active = state.movies.filter((m) => m.active && m.status === "now");
  if (!active.length) {
    shell(
      `<section class="section-width booking-section">${empty("Chưa có phim đang mở suất", "Khám phá bộ sưu tập và lưu phim để xem sau.", "Xem thư viện", "#movies")}</section>`,
    );
    return;
  }
  const m = movieBy(ui.movie) || active[0];
  ui.movie = m.id;
  const days = screeningDays();
  if (!days.some((d) => dayKey(d) === ui.day)) {
    const next = state.shows
      .filter(
        (s) =>
          s.movieId === m.id &&
          s.active &&
          roomBy(s.roomId)?.active &&
          s.startsAt > Date.now() &&
          (ui.cinema === "all" || roomBy(s.roomId).cinemaId === ui.cinema),
      )
      .sort((a, b) => a.startsAt - b.startsAt)[0];
    ui.day = next ? dayKey(next.startsAt) : dayKey(days[0]);
  }
  const shows = state.shows.filter(
    (s) =>
      s.movieId === m.id &&
      s.active &&
      roomBy(s.roomId)?.active &&
      s.startsAt > Date.now() &&
      dayKey(s.startsAt) === ui.day &&
      (ui.cinema === "all" || roomBy(s.roomId).cinemaId === ui.cinema),
  );
  shell(
    `<section class="page-intro compact-intro section-width"><span class="eyebrow">DÀNH MỘT KHOẢNG THỜI GIAN CHO ĐIỆN ẢNH</span><h1>Lên lịch cho <em>cảm xúc.</em></h1><p>Suất chiếu, rạp và giá vé dưới đây phục vụ trải nghiệm mô phỏng.</p></section><section class="section-width schedule-section"><div class="schedule-filters"><label>Phim của bạn<select id="schedule-movie">${active.map((x) => `<option value="${x.id}" ${x.id === m.id ? "selected" : ""}>${esc(x.title)}</option>`).join("")}</select></label><label>Rạp chiếu<select id="schedule-cinema"><option value="all">Tất cả rạp Hoà Hoà</option>${cinemas.map((c) => `<option value="${c.id}" ${ui.cinema === c.id ? "selected" : ""}>${c.name}</option>`).join("")}</select></label></div><div class="schedule-body"><aside class="schedule-movie"><img src="${safeImage(m.poster)}" alt="Poster ${esc(m.originalTitle)}"><span class="age-inline">${m.rating}</span><h2>${esc(m.title)}</h2><p>${esc(m.genre)} · ${m.duration} phút</p><button class="text-link" data-trailer="${m.id}">${icon("play", 17)} Xem trailer</button></aside><div class="schedule-right"><div class="date-strip" role="group" aria-label="Ngày chiếu">${days.map((d, i) => `<button data-day="${dayKey(d)}" class="${ui.day === dayKey(d) ? "selected" : ""}" aria-pressed="${ui.day === dayKey(d)}"><span>${i === 0 ? "Hôm nay" : i === 1 ? "Ngày mai" : d.toLocaleDateString("vi-VN", { weekday: "short" })}</span><strong>${d.getDate()}</strong><small>Tháng ${d.getMonth() + 1}</small></button>`).join("")}</div><div class="screening-list">${
      cinemas
        .filter((c) => shows.some((s) => roomBy(s.roomId).cinemaId === c.id))
        .map(
          (c) =>
            `<article class="cinema-show-card"><div class="cinema-show-title">${icon("location", 23)}<div><h3>${c.name}</h3><p>${c.area}</p></div><span class="format-badge">${c.feature.split(" · ")[0]}</span></div><div class="show-buttons">${shows
              .filter((s) => roomBy(s.roomId).cinemaId === c.id)
              .map(
                (s) =>
                  `<a href="#seats/${encodeURIComponent(s.id)}" class="showtime" data-show="${s.id}"><strong>${time(s.startsAt)}</strong><span>${esc(s.format)} · ${roomBy(s.roomId).name}</span><small>Từ ${money(s.price)}</small></a>`,
              )
              .join("")}</div></article>`,
        )
        .join("") ||
      empty(
        "Chưa có suất phù hợp",
        "Chọn ngày hoặc rạp khác để tìm buổi phim của bạn.",
        "Tất cả rạp",
        `#schedule?movie=${m.id}&cinema=all&day=${ui.day}`,
      )
    }</div><div class="schedule-note">${icon("shield", 19)}<span>Chọn ghế ở bước tiếp theo. Giá và sơ đồ ghế được hiển thị rõ trước khi xác nhận.</span></div></div></div></section>`,
  );
}
function seats() {
  const show = showBy(decodeURIComponent(routeId)),
    m = show && movieBy(show.movieId),
    room = show && roomBy(show.roomId);
  if (!show || !m || !room || !show.active || show.startsAt <= Date.now())
    return unavailable();
  if (ui.seatShow !== show.id) {
    ui.seatShow = show.id;
    ui.seats = [];
  }
  const occupied = activeBookings(state)
    .filter((b) => b.showId === show.id)
    .flatMap((b) => b.seats);
  ui.seats = ui.seats.filter((id) => !occupied.includes(id));
  const total = ticketPrice(show, room, ui.seats),
    cinema = cinemas.find((c) => c.id === room.cinemaId);
  shell(
    `<section class="section-width booking-section">${steps(0)}<div class="booking-heading"><div><a class="breadcrumb" href="#schedule?movie=${m.id}">Lịch chiếu / Chọn ghế</a><h1>${esc(m.title)}</h1><p>${cinema.name} · ${room.name} · ${time(show.startsAt)} · ${date(show.startsAt)}</p></div><span class="format-badge">${esc(show.format)}</span></div><div class="booking-layout"><section class="seat-panel"><div class="screen-line"><span>MÀN HÌNH</span></div><div class="seat-scroll"><div class="seat-map" role="group" aria-label="Sơ đồ ghế ${room.name}">${Array.from(
      { length: room.rows },
      (_, row) => {
        const letter = String.fromCharCode(65 + row);
        return `<div class="seat-row"><span class="row-label">${letter}</span>${seatsFor(
          room,
        )
          .filter((s) => s.row === letter)
          .map(
            (s) =>
              `<button class="seat ${s.type} ${ui.seats.includes(s.id) ? "selected" : ""} ${s.number === 5 ? "aisle" : ""}" data-seat="${s.id}" aria-label="Ghế ${s.id}${s.type === "vip" ? " VIP" : s.type === "couple" ? " đôi" : ""}${occupied.includes(s.id) ? ", đã giữ hoặc đặt" : ""}" aria-pressed="${ui.seats.includes(s.id)}" ${occupied.includes(s.id) ? "disabled" : ""}>${s.id}</button>`,
          )
          .join("")}<span class="row-label">${letter}</span></div>`;
      },
    ).join(
      "",
    )}</div></div><div class="seat-legend"><span><i></i>Thường</span><span><i class="vip"></i>VIP +25.000đ</span><span><i class="couple"></i>Đôi +35.000đ/ghế</span><span><i class="chosen"></i>Đang chọn</span><span><i class="occupied"></i>Đã giữ / đặt</span></div><p class="seat-help">Chọn tối đa 8 ghế. Dùng phím mũi tên để di chuyển trên sơ đồ. Giữ chỗ 5 phút từ khi tiếp tục.</p></section><aside class="order-summary"><div class="summary-film"><img src="${safeImage(m.poster)}" alt="" width="72" height="105"><div><span class="eyebrow">BUỔI PHIM CỦA BẠN</span><h2>${esc(m.title)}</h2><p>${show.format} · ${m.duration} phút</p></div></div><div class="summary-details"><p><span>Rạp</span><strong>${cinema.name}</strong></p><p><span>Suất chiếu</span><strong>${time(show.startsAt)} · ${dateShort(show.startsAt)}</strong></p><p><span>Ghế đã chọn</span><strong>${ui.seats.join(", ") || "Chưa chọn ghế"}</strong></p></div><p class="order-total"><span>Tổng vé (${ui.seats.length})</span><strong>${money(total)}</strong></p><button class="button full" id="hold" ${ui.seats.length ? "" : "disabled"}>Tiếp tục · Bắp & nước ${icon("bag", 18)}</button><p class="summary-fine">Chưa thanh toán · Giá mô phỏng</p></aside></div></section>`,
    { booking: true },
  );
}
function combos() {
  const b = bookingBy(routeId);
  if (!b) return unavailable();
  if (statusOf(b) !== "held") return expiredView(b);
  if (ui.bookingId !== b.id) {
    ui.bookingId = b.id;
    ui.comboDraft = Object.fromEntries(b.items.map((x) => [x.id, x.quantity]));
  }
  const draft = state.combos
    .filter((c) => c.active !== false)
    .map((c) => ({ id: c.id, quantity: ui.comboDraft[c.id] || 0 }));
  const preview = structuredClone(b);
  preview.items = draft
    .filter((x) => x.quantity)
    .map((x) => {
      const c = state.combos.find((c) => c.id === x.id);
      return { ...c, quantity: x.quantity };
    });
  preview.comboTotal = preview.items.reduce(
    (n, x) => n + x.price * x.quantity,
    0,
  );
  preview.total = b.ticketTotal + preview.comboTotal;
  shell(
    `<section class="section-width booking-section">${steps(1)}<div class="booking-heading"><div><span class="eyebrow">THÊM MỘT CHÚT NGỌT NGÀO</span><h1>Buổi phim ngon hơn.</h1><p>Chọn combo yêu thích hoặc tiếp tục mà không thêm bắp nước.</p></div><button class="text-link" data-cancel="${b.id}">Hủy giữ chỗ</button></div><div class="booking-layout"><div><div class="combo-grid">${state.combos
      .filter((c) => c.active !== false)
      .map((c) => comboCard(c, ui.comboDraft[c.id] || 0))
      .join(
        "",
      )}</div><p class="muted fine">Sản phẩm và giá được mô phỏng cho đồ án. Không có giao hàng hoặc nhận hàng thật tại rạp.</p></div>${bookingSummary(preview, { button: `<button class="button full" data-save-combos="${b.id}">Tiếp tục · Thanh toán ${icon("shield", 18)}</button>` })}</div></section>`,
    { booking: true },
  );
}
function checkout() {
  const b = bookingBy(routeId);
  if (!b) return unavailable();
  if (statusOf(b) !== "held") return expiredView(b);
  shell(
    `<section class="section-width booking-section">${steps(2)}<div class="booking-heading"><div><a class="breadcrumb" href="#combos/${b.id}">Bắp & nước / Thanh toán</a><h1>Xác nhận cuộc hẹn.</h1><p>Kiểm tra lần cuối trước khi tạo vé mô phỏng.</p></div><button class="text-link" data-cancel="${b.id}">Hủy giữ chỗ</button></div><div class="booking-layout"><section class="payment-panel"><div class="simulation-banner">${icon("shield", 27)}<div><strong>Đây là thanh toán giả lập</strong><p>Không chuyển khoản, không nhập số thẻ. Không có khoản tiền nào được thu. Vé không có giá trị vào rạp.</p></div></div><h2>Phương thức mô phỏng</h2><fieldset class="payment-methods"><legend class="sr-only">Chọn phương thức thanh toán mô phỏng</legend>${[
      ["vnpay", "VNPAY", "Cổng thanh toán mô phỏng"],
      ["momo", "MoMo", "Ví điện tử mô phỏng"],
      ["card", "Thẻ ngân hàng", "Không yêu cầu thông tin thẻ"],
    ]
      .map(
        ([id, name, desc], i) =>
          `<label class="payment-option"><input type="radio" name="method" value="${id}" ${i === 0 ? "checked" : ""}><span class="method-logo ${id}">${id === "card" ? "CARD" : name}</span><span><strong>${name}</strong><small>${desc}</small></span></label>`,
      )
      .join(
        "",
      )}</fieldset><label class="scenario-label">Kịch bản trải nghiệm<select id="payment-outcome"><option value="success">Giao dịch thành công</option><option value="failure">Giao dịch bị từ chối (thử lại được)</option></select></label><label class="consent"><input type="checkbox" id="consent"><span>Tôi đã kiểm tra phim, suất chiếu, ghế và combo; tôi hiểu đây là thanh toán mô phỏng.</span></label><div class="payment-security">${icon("shield", 18)}<span>Dữ liệu demo lưu trên thiết bị này. Không gửi thông tin thanh toán tới bên thứ ba.</span></div></section>${bookingSummary(b, { button: `<button class="button full" id="checkout" data-checkout="${b.id}" disabled>Xác nhận thanh toán mô phỏng</button>` })}</div></section>`,
    { booking: true },
  );
}
function tickets() {
  const list = state.bookings
    .filter((b) => b.owner === owner)
    .slice()
    .reverse();
  shell(
    `<section class="page-intro section-width"><span class="eyebrow">NHỮNG CUỘC HẸN ĐƯỢC LƯU GIỮ</span><h1>Vé của <em>bạn.</em></h1><p>Vé và giữ chỗ trên thiết bị này. Tất cả đều là vé mô phỏng, không có giá trị vào rạp.</p></section><section class="section-width tickets-section"><div class="ticket-list">${list.map(ticketCard).join("") || empty("Một buổi phim đang chờ bạn", "Bắt đầu bằng một câu chuyện khiến bạn tò mò.", "Khám phá phim", "#movies")}</div></section>`,
  );
}
function ticket() {
  const b = bookingBy(routeId);
  if (!b) return unavailable();
  if (b.status !== "confirmed") return expiredView(b);
  const c = cinemas.find((c) => c.id === b.snapshot.cinemaId);
  shell(
    `<section class="section-width ticket-result">${steps(3)}<div class="success-heading"><span class="success-icon">${icon("check", 30)}</span><span class="eyebrow">ĐÃ XÁC NHẬN · THANH TOÁN MÔ PHỎNG</span><h1>Hẹn bạn tại <em>màn ảnh lớn.</em></h1><p>Vé demo đã sẵn sàng. Không có khoản tiền nào được thu.</p></div><article class="full-ticket"><div class="ticket-main"><img src="${safeImage(b.snapshot.poster)}" alt="Poster ${esc(b.snapshot.movie)}"><div><span class="eyebrow">HOÀ HOÀ CINEMA</span><h2>${esc(b.snapshot.movie)}</h2><p>${esc(c?.name)} · ${esc(b.snapshot.room)}</p><div class="ticket-data"><div><small>NGÀY CHIẾU</small><strong>${dateShort(b.snapshot.startsAt)}</strong></div><div><small>GIỜ CHIẾU</small><strong>${time(b.snapshot.startsAt)}</strong></div><div><small>GHẾ CỦA BẠN</small><strong>${b.seats.join(", ")}</strong></div></div><p>${esc(b.snapshot.format)} · ${esc(b.snapshot.language)}</p>${b.items.length ? `<p class="ticket-combos">${b.items.map((x) => `${esc(x.name)} × ${x.quantity}`).join(" · ")}</p>` : ""}<p>Tổng mô phỏng <strong>${money(b.total)}</strong></p></div></div><div class="ticket-stub"><canvas data-qr="${b.id}" aria-label="Mã QR vé mô phỏng"></canvas><strong>VÉ DEMO</strong><small>KHÔNG CÓ GIÁ TRỊ VÀO RẠP</small><code>${esc(b.id)}</code></div></article><div class="ticket-actions"><button class="button" data-download-qr="${b.id}">${icon("download")} Tải mã QR</button><button class="button outline" data-print>${icon("ticket")} In vé demo</button><a class="text-link" href="#tickets">Vé của tôi</a></div></section>`,
  );
}
function expiredView(b) {
  if (b.status === "confirmed") {
    go(`ticket/${b.id}`);
    return;
  }
  shell(
    `<section class="section-width booking-section">${empty(statusOf(b) === "expired" ? "Giữ chỗ đã hết hạn" : statusOf(b) === "cancelled" ? "Bạn đã hủy giữ chỗ" : "Không thể tiếp tục", "Bạn có thể chọn một suất chiếu khác và tạo giữ chỗ mới.", "Chọn lại suất chiếu", `#schedule?movie=${showBy(b.showId)?.movieId || ""}`)}</section>`,
  );
}
function unavailable() {
  shell(
    `<section class="section-width booking-section">${empty("Suất chiếu chưa sẵn sàng", "Suất đã bắt đầu, đóng bán hoặc đặt chỗ không thuộc thiết bị này.", "Tìm suất khác", "#schedule")}</section>`,
  );
}
function cinemasPage() {
  shell(
    `<section class="page-intro section-width"><span class="eyebrow">YOUR SPACE FOR CINEMA</span><h1>Bước vào một<br><em>thế giới khác.</em></h1><p>Ba không gian rạp được thiết kế trong mô hình Hoà Hoà Cinema. Địa điểm và tiện ích là thông tin mô phỏng cho đồ án.</p></section><section class="section-width cinema-grid">${cinemas.map((c, i) => `<article class="venue-card"><div class="venue-visual venue-${i}"><div class="venue-screen"></div><div class="venue-seats">${Array.from({ length: 24 }, () => "<i></i>").join("")}</div><span>${c.feature}</span></div><div class="venue-copy"><span class="eyebrow">${c.area}</span><h2>${c.name}</h2><p>${c.description}</p><div class="venue-tags"><span>4 phòng chiếu</span><span>Ghế VIP / ghế đôi</span><span>Combo tại quầy</span></div><a class="button outline full" href="#schedule?cinema=${c.id}">Xem lịch tại rạp</a></div></article>`).join("")}</section><section class="section section-width"><div class="section-heading"><div><span class="eyebrow">BẮP NƯỚC & NHỮNG CUỘC HẸN</span><h2>Vị ngon đi cùng cảm xúc<span>.</span></h2></div></div><div class="combo-showcase">${state.combos
      .filter((c) => c.active !== false)
      .map(
        (c) =>
          `<article>${snackArt(c.icon)}<h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><strong>${money(c.price)}</strong></article>`,
      )
      .join("")}</div></section>`,
  );
}
function about() {
  shell(
    `<section class="page-intro section-width"><span class="eyebrow">MỘT DỰ ÁN, MỘT BẢN SẮC RIÊNG</span><h1>Hoà Hoà <em>Cinema.</em></h1><p>Đồ án Nhóm 7 · Chủ nhiệm Phạm Phước Hòa · Thành viên Phạm Tuấn Anh. Hệ thống được xây dựng độc lập với TTTM-app.</p></section><section class="section-width prose"><h2>Trải nghiệm mô phỏng, câu chuyện có thật</h2><p>Danh mục sử dụng ${state.movies.filter((m) => m.tmdbId).length} phim có thật. Nội dung giới thiệu tiếng Việt được biên soạn ngắn cho đồ án. Hình ảnh poster và backdrop tham khảo từ TMDB; bản quyền thuộc các hãng phim và chủ sở hữu tương ứng. Một số phông nền là bản cắt từ poster, không được mô tả là cảnh phim.</p><p>Website không bán vé, không thu tiền, không khẳng định có quyền phát hành hoặc chiếu các phim này. Tên rạp, lịch chiếu, giá, độ tuổi hướng dẫn và sản phẩm được mô phỏng. Chất lượng giao diện hướng đến trải nghiệm cao cấp; đây chưa phải dịch vụ thương mại vận hành thực tế.</p><h2>Nguồn nội dung</h2><p>TMDB là nguồn tham khảo hình ảnh và định danh phim. Dự án không được TMDB chứng nhận hoặc bảo trợ. Trailer mở từ YouTube của hãng phát hành hoặc đơn vị giới thiệu trailer; không lưu trữ lại video.</p><div class="source-brand"><a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" aria-label="The Movie Database"><svg viewBox="0 0 185 28" role="img" aria-label="TMDB"><text x="0" y="23" font-family="Arial,sans-serif" font-weight="900" font-size="28" fill="#90cea1">TMDB</text><rect x="90" y="5" width="90" height="20" rx="10" fill="#01b4e4"/></svg></a><a class="text-link" href="https://developer.themoviedb.org/docs/faq" target="_blank" rel="noopener noreferrer">Điều kiện sử dụng nguồn TMDB</a></div><h2>Dữ liệu và quyền riêng tư</h2><p>Đặt chỗ, vé, phim đã lưu và chỉnh sửa Dashboard được lưu trong trình duyệt này. Không có tài khoản thật hoặc đồng bộ nhiều thiết bị. Bản v2 dùng vùng lưu trữ riêng, không ghi đè dữ liệu demo cũ. Phần SQL Supabase là nền tảng chuẩn bị; giao diện hiện chưa kết nối database online.</p><h2>Tra cứu từng phim</h2><div class="source-table">${state.movies
      .filter((m) => m.tmdbId)
      .map(
        (m) =>
          `<article><strong>${esc(m.originalTitle)} (${m.year})</strong><a href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">Thông tin & hình TMDB</a><a href="${esc(m.trailer)}" target="_blank" rel="noopener noreferrer">Trailer YouTube</a><small>${m.backdropType === "poster-crop" ? "Phông nền cắt từ poster" : "Poster & backdrop tham khảo"}</small></article>`,
      )
      .join("")}</div></section>`,
  );
}
function guide() {
  shell(
    `<section class="page-intro section-width"><span class="eyebrow">ĐẶT VÉ THẬT DỄ DÀNG</span><h1>Bốn bước cho<br><em>một cuộc hẹn.</em></h1></section><section class="section-width guide-grid">${[
      [
        "film",
        "Chọn phim & suất chiếu",
        "Tìm bộ phim bạn thích, chọn ngày và rạp phù hợp. Tất cả suất chiếu là dữ liệu mô phỏng.",
      ],
      [
        "ticket",
        "Chọn đúng chỗ yêu thích",
        "Chọn tối đa 8 ghế thường, VIP hoặc đôi. Khi tiếp tục, ghế được giữ trong 5 phút trên trình duyệt.",
      ],
      [
        "bag",
        "Thêm vị ngon & xác nhận",
        "Chọn combo hoặc bỏ qua, kiểm tra tổng tiền rồi xác nhận mô phỏng. Có thể thử kịch bản thất bại và thanh toán lại.",
      ],
      [
        "check",
        "Lưu vé & mã QR",
        "Mở vé trong mục Vé của tôi, tải QR hoặc in vé demo. Vé không có giá trị vào rạp.",
      ],
    ]
      .map(
        ([i, t, d], index) =>
          `<article><span>${icon(i, 30)}</span><small>BƯỚC ${index + 1}</small><h2>${t}</h2><p>${d}</p></article>`,
      )
      .join("")}</section>`,
  );
}
function notFound() {
  shell(
    `<section class="section-width booking-section">${empty("Trang này chưa có trong lịch chiếu", "Trở về trang chủ và khám phá những câu chuyện khác.", "Về trang chủ", "#home")}</section>`,
  );
}
function render() {
  clearInterval(timer);
  (
    ({
      home,
      movies,
      movie,
      schedule,
      seats,
      combos,
      checkout,
      tickets,
      ticket,
      cinemas: cinemasPage,
      about,
      guide,
      admin: adminPage,
    })[route] || notFound
  )();
  timer = setInterval(updateCountdown, 1000);
}
function updateCountdown() {
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const b = bookingBy(el.dataset.countdown);
    if (!b) return;
    const seconds = Math.max(0, Math.ceil((b.expiresAt - Date.now()) / 1000));
    el.textContent = seconds
      ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
      : "Đã hết hạn";
    el.closest(".hold-clock")?.classList.toggle("urgent", seconds < 60);
    if (!seconds)
      document
        .querySelectorAll("#checkout,[data-save-combos]")
        .forEach((x) => (x.disabled = true));
  });
}
async function renderQr() {
  for (const canvas of document.querySelectorAll("[data-qr]")) {
    try {
      await QRCode.toCanvas(
        canvas,
        JSON.stringify({ type: "HHC_DEMO_ONLY", id: canvas.dataset.qr }),
        {
          width: canvas.closest(".ticket-stub") ? 176 : 116,
          margin: 2,
          color: { dark: "#141619", light: "#ffffff" },
        },
      );
    } catch {
      toast(
        "Không thể tạo QR. Mã vé dạng chữ vẫn còn trong thông tin vé.",
        "error",
      );
    }
  }
}
function openModal(content, label) {
  const modal = document.querySelector("#modal");
  modal.setAttribute("aria-label", label);
  modal.innerHTML = `<button class="modal-close icon-button" data-close-modal aria-label="Đóng">${icon("close")}</button>${content}`;
  modal.showModal();
  modal.addEventListener("close", () => (modal.innerHTML = ""), { once: true });
  modal.addEventListener(
    "click",
    (e) => {
      if (e.target === modal) modal.close();
    },
    { once: true },
  );
}
function trailer(id) {
  const m = movieBy(id);
  if (!m || !/^[A-Za-z0-9_-]{11}$/.test(m.trailerId))
    throw new Error("Trailer chưa sẵn sàng.");
  openModal(
    `<div class="trailer-modal"><span class="eyebrow">OFFICIAL / REFERENCE TRAILER</span><h2>${esc(m.originalTitle)}</h2><div class="trailer-placeholder" id="trailer-holder"><img src="${safeImage(m.backdrop)}" alt="${esc(m.originalTitle)}"><button class="button" data-play-trailer="${m.id}">${icon("play")} Phát trailer trên YouTube</button></div><p>Video do YouTube cung cấp. Chỉ tải trình phát khi bạn chọn phát.</p><a class="text-link" href="${esc(m.trailer)}" target="_blank" rel="noopener noreferrer">Mở trailer trực tiếp trên YouTube</a></div>`,
    `Trailer ${m.originalTitle}`,
  );
}
function showSearch() {
  openModal(
    `<div class="search-dialog"><span class="eyebrow">TÌM CÂU CHUYỆN CỦA BẠN</span><h2>Hôm nay, xem gì?</h2><label class="input-icon">${icon("search")}<input id="global-search" type="search" placeholder="Nhập tên phim hoặc đạo diễn…" aria-label="Tìm phim trong thư viện"></label><div id="search-results" class="search-results"><p class="muted">Tìm trong ${state.movies.filter((m) => m.active).length} phim của Hoà Hoà.</p></div></div>`,
    "Tìm kiếm phim",
  );
  document.querySelector("#global-search").focus();
}
function adminPage() {
  renderAdmin();
}
// Admin rendering and form handling are defined below to keep public routes together.
function renderAdmin() {
  const confirmed = state.bookings.filter((b) => b.status === "confirmed"),
    total = confirmed.reduce((n, b) => n + b.total, 0),
    sold = confirmed.reduce((n, b) => n + b.seats.length, 0);
  const tab = ui.admin;
  const nav = [
    ["overview", "Tổng quan", "grid"],
    ["movies", "Phim", "film"],
    ["shows", "Suất chiếu", "calendar"],
    ["bookings", "Đơn đặt vé", "ticket"],
    ["combos", "Combo", "bag"],
    ["rooms", "Phòng chiếu", "location"],
  ];
  let content = "";
  if (tab === "overview")
    content = `<div class="admin-stats">${[
      ["Tổng mô phỏng", money(total), "Không thu tiền thật"],
      ["Ghế đã xác nhận", sold, "Từ các vé trên thiết bị"],
      ["Phim trong thư viện", state.movies.length, "Dữ liệu tham khảo"],
      [
        "Đang giữ chỗ",
        activeBookings(state).filter((b) => b.status === "held").length,
        "Giữ chỗ còn hiệu lực",
      ],
    ]
      .map(
        ([name, value, desc]) =>
          `<article><span>${name}</span><strong>${value}</strong><small>${desc}</small></article>`,
      )
      .join(
        "",
      )}</div><div class="admin-overview-grid"><section class="admin-panel"><h2>Hoạt động theo rạp</h2><div class="bar-chart">${cinemas
      .map((c) => {
        const value = confirmed
          .filter((b) => b.snapshot.cinemaId === c.id)
          .reduce((n, b) => n + b.total, 0);
        return `<div><span>${c.name}</span><div><i style="width:${total ? Math.max(2, (value / total) * 100) : 0}%"></i></div><strong>${money(value)}</strong></div>`;
      })
      .join(
        "",
      )}</div>${!confirmed.length ? '<p class="muted">Chưa có giao dịch mô phỏng. Tạo vé để xem thống kê.</p>' : ""}</section><section class="admin-panel"><h2>Trạng thái hệ thống</h2><ul class="system-status"><li><span>Chế độ</span><strong>Demo trên trình duyệt</strong></li><li><span>Thanh toán</span><strong>Mô phỏng</strong></li><li><span>Supabase</span><strong>Chưa kết nối</strong></li><li><span>Chủ nhiệm</span><strong>Phạm Phước Hòa</strong></li><li><span>Phòng đang mở</span><strong>${state.rooms.filter((r) => r.active).length}</strong></li></ul></section></div><section class="admin-panel"><h2>Đơn gần đây</h2>${bookingTable(state.bookings.slice(-6).reverse())}</section>`;
  if (tab === "movies")
    content = `<section class="admin-panel"><div class="panel-heading"><h2>Thư viện phim (${state.movies.length})</h2><button class="button small" data-edit-movie="new">${icon("plus", 17)} Thêm phim mẫu</button></div><div class="table-scroll"><table><thead><tr><th>Phim</th><th>Thể loại</th><th>Thời lượng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${state.movies
      .filter((m) =>
        `${m.title} ${m.originalTitle}`
          .toLocaleLowerCase("vi")
          .includes(ui.adminSearch.toLocaleLowerCase("vi")),
      )
      .map(
        (m) =>
          `<tr><td><div class="table-movie"><img src="${safeImage(m.poster)}" alt="" loading="lazy"><div><strong>${esc(m.title)}</strong><small>${m.year} · ${esc(m.originalTitle)}</small></div></div></td><td>${esc(m.genre)}</td><td>${m.duration} phút</td><td><span class="status ${m.active ? "confirmed" : "cancelled"}">${m.active ? "Đang hiển thị" : "Đã ẩn"}</span></td><td><button class="text-link" data-edit-movie="${m.id}">Chỉnh sửa</button></td></tr>`,
      )
      .join("")}</tbody></table></div></section>`;
  if (tab === "shows")
    content = `<section class="admin-panel"><div class="panel-heading"><h2>Lịch chiếu sắp tới</h2><button class="button small" data-add-show>${icon("plus", 17)} Thêm suất</button></div><div class="table-scroll"><table><thead><tr><th>Phim</th><th>Rạp / phòng</th><th>Ngày giờ</th><th>Giá thường</th><th>Trạng thái</th></tr></thead><tbody>${state.shows
      .filter(
        (s) =>
          s.startsAt > Date.now() &&
          movieBy(s.movieId)
            ?.title.toLocaleLowerCase("vi")
            .includes(ui.adminSearch.toLocaleLowerCase("vi")),
      )
      .sort((a, b) => a.startsAt - b.startsAt)
      .slice(0, 80)
      .map(
        (s) =>
          `<tr><td><strong>${esc(movieBy(s.movieId).title)}</strong></td><td>${esc(cinemas.find((c) => c.id === roomBy(s.roomId).cinemaId)?.name)}<small>${roomBy(s.roomId).name}</small></td><td>${dateShort(s.startsAt)} · ${time(s.startsAt)}</td><td>${money(s.price)}</td><td><button class="status-button ${s.active ? "confirmed" : "cancelled"}" data-toggle-show="${s.id}">${s.active ? "Đóng bán" : "Mở bán"}</button></td></tr>`,
      )
      .join(
        "",
      )}</tbody></table></div><p class="fine muted">Hiển thị tối đa 80 suất gần nhất. Dùng tìm kiếm để lọc theo tên phim.</p></section>`;
  if (tab === "bookings")
    content = `<section class="admin-panel"><h2>Đơn đặt vé (${state.bookings.length})</h2>${bookingTable(
      state.bookings
        .filter((b) =>
          `${b.id} ${b.snapshot.movie}`
            .toLocaleLowerCase("vi")
            .includes(ui.adminSearch.toLocaleLowerCase("vi")),
        )
        .slice()
        .reverse(),
    )}</section>`;
  if (tab === "combos")
    content = `<div class="admin-combos">${state.combos.map((c) => `<form class="admin-panel" data-admin-combo="${c.id}">${snackArt(c.icon)}<h2>${esc(c.name)}</h2><label>Giá mô phỏng (đ)<input name="price" type="number" min="1000" max="1000000" step="1000" value="${c.price}" required></label><label class="check-inline"><input type="checkbox" name="active" ${c.active !== false ? "checked" : ""}> Đang phục vụ</label><button class="button small">Lưu combo</button></form>`).join("")}</div>`;
  if (tab === "rooms")
    content = `<div class="admin-room-grid">${state.rooms.map((r) => `<article class="admin-panel"><span class="eyebrow">${esc(cinemas.find((c) => c.id === r.cinemaId)?.name)}</span><h2>${r.name}</h2><p>${r.rows * r.columns} ghế · ${r.columns} ghế mỗi hàng</p><p class="fine muted">Thường · VIP · Đôi</p><button class="button outline small" data-toggle-room="${r.id}">${r.active ? "Tạm đóng phòng" : "Mở phòng"}</button></article>`).join("")}</div>`;
  shell(
    `<section class="admin-shell"><aside class="admin-sidebar"><span class="eyebrow">HOÀ HOÀ STUDIO</span><h2>Dashboard<span>.</span></h2><nav aria-label="Điều hướng quản trị">${nav.map(([key, label, i]) => `<button data-admin-tab="${key}" class="${tab === key ? "active" : ""}" ${tab === key ? 'aria-current="page"' : ""}>${icon(i, 18)}${label}</button>`).join("")}</nav><div class="admin-sidebar-note">${icon("shield", 22)}<strong>Không gian thực hành</strong><p>Dashboard công khai, dữ liệu local. Không phải phân quyền quản trị thật.</p></div><a href="#home" class="text-link">Về website</a></aside><div class="admin-main"><div class="admin-topline"><div><span class="eyebrow">NHÓM 7 · HỆ THỐNG MÔ PHỎNG</span><h1>${nav.find((x) => x[0] === tab)[1]}</h1></div><label class="input-icon admin-search">${icon("search", 18)}<input id="admin-search" aria-label="Tìm trong Dashboard" placeholder="Tìm phim, đơn vé…" value="${esc(ui.adminSearch)}"></label></div><div class="admin-banner">${icon("shield", 18)} Mọi thay đổi chỉ lưu trên trình duyệt này. Không có tài khoản hoặc doanh thu thật.</div>${content}</div></section>`,
    { admin: true },
  );
}
function bookingTable(bookings) {
  return bookings.length
    ? `<div class="table-scroll"><table><thead><tr><th>Mã đơn / phim</th><th>Ghế</th><th>Tổng mô phỏng</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${bookings.map((b) => `<tr><td><strong>${esc(b.snapshot.movie)}</strong><small>${esc(b.id.slice(0, 18))}…</small></td><td>${b.seats.join(", ")}</td><td>${money(b.total)}</td><td><span class="status ${statusOf(b)}">${statusText(b)}</span></td><td>${b.status === "held" && statusOf(b) === "held" ? `<button class="text-link" data-admin-cancel="${b.id}">Hủy giữ chỗ</button>` : "—"}</td></tr>`).join("")}</tbody></table></div>`
    : '<p class="muted">Chưa có đơn đặt vé trên thiết bị này.</p>';
}
function editMovie(id) {
  const m = movieBy(id);
  openModal(
    `<form id="movie-form" class="form-modal"><span class="eyebrow">THƯ VIỆN MÔ PHỎNG</span><h2>${m ? "Chỉnh sửa phim" : "Thêm phim mẫu"}</h2><input name="id" type="hidden" value="${m?.id || ""}"><label>Tên phim<input name="title" required maxlength="100" value="${esc(m?.title || "")}"></label><div class="form-row"><label>Thể loại<input name="genre" required maxlength="60" value="${esc(m?.genre || "")}"></label><label>Thời lượng (phút)<input name="duration" type="number" min="1" max="220" required value="${m?.duration || 100}"></label></div><label>Giới thiệu<textarea name="description" maxlength="600" rows="3">${esc(m?.description || "")}</textarea></label><label>URL poster (HTTPS)<input name="poster" type="url" value="${esc(m?.poster || "")}"></label><label>Suất demo<select name="status"><option value="now" ${m?.status === "now" ? "selected" : ""}>Đang mở suất</option><option value="soon" ${m?.status === "soon" ? "selected" : ""}>Sắp mở suất</option></select></label><label class="check-inline"><input type="checkbox" name="active" ${m?.active !== false ? "checked" : ""}> Hiển thị phim</label><button class="button full">Lưu phim</button></form>`,
    "Chỉnh sửa phim",
  );
  document.querySelector("#movie-form [name=poster]").value =
    m?.posterSource || m?.poster || "";
}
function addShow() {
  openModal(
    `<form id="show-form" class="form-modal"><span class="eyebrow">LỊCH CHIẾU MÔ PHỎNG</span><h2>Thêm suất chiếu</h2><label>Phim<select name="movie">${state.movies
      .filter((m) => m.active)
      .map((m) => `<option value="${m.id}">${esc(m.title)}</option>`)
      .join("")}</select></label><label>Phòng<select name="room">${state.rooms
      .filter((r) => r.active)
      .map(
        (r) =>
          `<option value="${r.id}">${cinemas.find((c) => c.id === r.cinemaId)?.name} · ${r.name}</option>`,
      )
      .join(
        "",
      )}</select></label><label>Ngày giờ<input type="datetime-local" name="start" required></label><label>Giá ghế thường (đ)<input type="number" name="price" min="1000" max="1000000" step="1000" required value="90000"></label><p class="fine muted">Kiểm tra trùng lịch và 20 phút dọn phòng trước khi lưu.</p><button class="button full">Lưu suất chiếu</button></form>`,
    "Thêm suất chiếu",
  );
}
window.addEventListener("hashchange", () =>
  work(async () => {
    document.querySelector("#modal")?.close();
    await refresh();
    parseRoute();
    if (route === "schedule") {
      ui.movie = params.get("movie") || ui.movie;
      ui.cinema = params.get("cinema") || "all";
      ui.day = params.get("day") || "";
    }
    if (route === "movies") {
      ui.collection = params.get("collection") || "all";
      ui.genre = params.get("genre") || "";
      ui.query = "";
    }
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
    const h = document.querySelector("h1");
    h?.setAttribute("tabindex", "-1");
    h?.focus({ preventScroll: true });
  }),
);
app.addEventListener("click", (e) => {
  const t = e.target.closest("button,a");
  if (!t) return;
  if (t.dataset.closeModal !== undefined) {
    document.querySelector("#modal").close();
    return;
  }
  if (t.dataset.search !== undefined) {
    showSearch();
    return;
  }
  if (t.dataset.menu !== undefined) {
    openModal(
      `<nav class="mobile-nav" aria-label="Điều hướng di động">${[
        ["home", "Khám phá"],
        ["movies", "Thư viện phim"],
        ["schedule", "Lịch chiếu"],
        ["cinemas", "Rạp & trải nghiệm"],
        ["tickets", "Vé của tôi"],
        ["about", "Về dự án"],
        ["admin", "Dashboard demo"],
      ]
        .map(([r, n]) => `<a href="#${r}">${n}</a>`)
        .join("")}</nav>`,
      "Menu Hoà Hoà Cinema",
    );
    return;
  }
  if (t.dataset.trailer) {
    trailer(t.dataset.trailer);
    return;
  }
  if (t.dataset.playTrailer) {
    const m = movieBy(t.dataset.playTrailer);
    document.querySelector("#trailer-holder").innerHTML =
      `<iframe title="Trailer ${esc(m.originalTitle)}" src="https://www.youtube-nocookie.com/embed/${m.trailerId}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    return;
  }
  if (t.dataset.hero !== undefined) {
    ui.hero = Number(t.dataset.hero);
    home();
    return;
  }
  if (t.dataset.collection) {
    ui.collection = t.dataset.collection;
    movies();
    return;
  }
  if (t.dataset.clearFilters !== undefined) {
    ui.query = "";
    ui.genre = "";
    ui.collection = "all";
    ui.sort = "featured";
    movies();
    return;
  }
  if (t.dataset.day) {
    ui.day = t.dataset.day;
    schedule();
    return;
  }
  if (t.dataset.seat) {
    if (ui.seats.includes(t.dataset.seat))
      ui.seats = ui.seats.filter((x) => x !== t.dataset.seat);
    else if (ui.seats.length < 8) ui.seats.push(t.dataset.seat);
    else return toast("Bạn có thể chọn tối đa 8 ghế.", "error");
    seats();
    document
      .querySelector(`[data-seat="${t.dataset.seat}"]`)
      ?.focus({ preventScroll: true });
    return;
  }
  if (t.dataset.combo) {
    const q = ui.comboDraft[t.dataset.combo] || 0;
    ui.comboDraft[t.dataset.combo] = Math.max(
      0,
      Math.min(5, q + Number(t.dataset.delta)),
    );
    combos();
    return;
  }
  if (t.dataset.adminTab) {
    ui.admin = t.dataset.adminTab;
    ui.adminSearch = "";
    renderAdmin();
    return;
  }
  if (t.dataset.editMovie) {
    editMovie(t.dataset.editMovie);
    return;
  }
  if (t.dataset.addShow !== undefined) {
    addShow();
    return;
  }
  if (t.dataset.print !== undefined) {
    window.print();
    return;
  }
  work(async () => {
    if (t.dataset.favorite) {
      await transact((s) => {
        s.favorites = s.favorites.includes(t.dataset.favorite)
          ? s.favorites.filter((x) => x !== t.dataset.favorite)
          : [...s.favorites, t.dataset.favorite];
      });
      await refresh();
      render();
      toast(
        state.favorites.includes(t.dataset.favorite)
          ? "Đã lưu phim vào bộ sưu tập."
          : "Đã bỏ lưu phim.",
      );
    }
    if (t.id === "hold") {
      await refresh();
      const b = await transact((s) =>
        holdBooking(s, {
          showId: ui.seatShow,
          seats: ui.seats,
          owner,
          requestId: crypto.randomUUID(),
        }),
      );
      ui.bookingId = null;
      go(`combos/${b.id}`);
    }
    if (t.dataset.saveCombos) {
      await transact((s) =>
        updateCombos(
          s,
          t.dataset.saveCombos,
          owner,
          Object.entries(ui.comboDraft).map(([id, quantity]) => ({
            id,
            quantity,
          })),
        ),
      );
      go(`checkout/${t.dataset.saveCombos}`);
    }
    if (t.dataset.checkout) {
      if (!document.querySelector("#consent").checked) return;
      const method = document.querySelector("[name=method]:checked").value,
        outcome = document.querySelector("#payment-outcome").value;
      t.disabled = true;
      t.textContent = "Đang mô phỏng xác nhận…";
      const b = await transact((s) =>
        checkoutBooking(s, t.dataset.checkout, owner, { method, outcome }),
      );
      await refresh();
      if (b.paymentFailed) {
        checkout();
        toast(
          "Giao dịch mô phỏng bị từ chối. Ghế vẫn được giữ đến hết thời hạn; bạn có thể thử lại.",
          "error",
        );
      } else go(`ticket/${b.id}`);
    }
    if (t.dataset.cancel) {
      await transact((s) => cancelBooking(s, t.dataset.cancel, owner));
      go("tickets");
    }
    if (t.dataset.adminCancel) {
      await transact((s) => {
        const b = s.bookings.find((x) => x.id === t.dataset.adminCancel);
        cancelBooking(s, b.id, b.owner);
      });
      await refresh();
      renderAdmin();
      toast("Đã hủy giữ chỗ demo.");
    }
    if (t.dataset.toggleShow) {
      await transact((s) => {
        const show = s.shows.find((x) => x.id === t.dataset.toggleShow);
        if (show.active) show.active = false;
        else setShow(s, { ...show, active: true });
      });
      await refresh();
      renderAdmin();
    }
    if (t.dataset.toggleRoom) {
      await transact((s) => {
        const room = s.rooms.find((x) => x.id === t.dataset.toggleRoom);
        room.active = !room.active;
      });
      await refresh();
      renderAdmin();
    }
    if (t.dataset.downloadQr) {
      const b = bookingBy(t.dataset.downloadQr);
      if (!b || b.status !== "confirmed") return;
      const url = await QRCode.toDataURL(
        JSON.stringify({ type: "HHC_DEMO_ONLY", id: b.id }),
        { width: 600, margin: 3 },
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `${b.id}-DEMO.png`;
      a.click();
    }
  });
});
app.addEventListener("input", (e) => {
  if (e.target.id === "catalog-search") {
    ui.query = e.target.value;
    document.querySelector("#catalog-grid").innerHTML =
      filteredMovies().map(card).join("") ||
      empty("Chưa tìm thấy phim", "Thử từ khóa hoặc bộ lọc khác.", "", "");
    document.querySelector("#result-count").textContent = countLabel();
    bindMediaFallback();
  }
  if (e.target.id === "global-search") {
    const q = e.target.value.toLocaleLowerCase("vi");
    document.querySelector("#search-results").innerHTML = q
      ? state.movies
          .filter(
            (m) =>
              m.active &&
              `${m.title} ${m.originalTitle} ${m.director}`
                .toLocaleLowerCase("vi")
                .includes(q),
          )
          .slice(0, 8)
          .map(
            (m) =>
              `<a href="#movie/${m.id}" class="search-result"><img src="${safeImage(m.poster)}" alt=""><div><strong>${esc(m.title)}</strong><span>${m.year} · ${m.duration} phút · ${esc(m.genre)}</span></div>${icon("chevron", 18)}</a>`,
          )
          .join("") || '<p class="muted">Không tìm thấy phim phù hợp.</p>'
      : '<p class="muted">Nhập tên phim hoặc đạo diễn để tìm kiếm.</p>';
  }
  if (e.target.id === "consent") {
    const b = bookingBy(routeId);
    document.querySelector("#checkout").disabled =
      !e.target.checked || !b || statusOf(b) !== "held";
  }
});
app.addEventListener("change", (e) => {
  if (e.target.id === "genre") {
    ui.genre = e.target.value;
    movies();
  }
  if (e.target.id === "sort") {
    ui.sort = e.target.value;
    movies();
  }
  if (e.target.id === "schedule-movie") {
    ui.movie = e.target.value;
    ui.day = "";
    schedule();
  }
  if (e.target.id === "schedule-cinema") {
    ui.cinema = e.target.value;
    schedule();
  }
  if (e.target.id === "admin-search") {
    ui.adminSearch = e.target.value;
    renderAdmin();
  }
});
app.addEventListener("keydown", (e) => {
  if (
    e.target.dataset.seat &&
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
  ) {
    e.preventDefault();
    const buttons = [...document.querySelectorAll("[data-seat]")],
      index = buttons.indexOf(e.target),
      delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[
        e.key
      ];
    let next = index + delta;
    while (next >= 0 && next < buttons.length && buttons[next].disabled)
      next += delta;
    buttons[next]?.focus();
  }
});
app.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target,
    data = new FormData(form),
    formId = form.getAttribute("id");
  if (formId === "quick-book") {
    go(`schedule?movie=${data.get("movie")}&cinema=${data.get("cinema")}`);
    return;
  }
  work(async () => {
    if (formId === "movie-form")
      await transact((s) => {
        const id = data.get("id"),
          old = s.movies.find((m) => m.id === id);
        const title = data.get("title").trim(),
          genre = data.get("genre").trim(),
          duration = Number(data.get("duration")),
          poster = data.get("poster").trim();
        if (
          !title ||
          !genre ||
          !Number.isInteger(duration) ||
          duration < 1 ||
          duration > 220 ||
          (poster && !safeImage(poster))
        )
          throw new Error("Thông tin phim không hợp lệ; ảnh phải dùng HTTPS.");
        const m = {
          ...(old || {
            id: crypto.randomUUID(),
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
          duration,
          description: data.get("description").trim(),
          poster: old && poster === old.posterSource ? old.poster : poster,
          posterSource: poster,
          backdrop: old?.backdrop || poster,
          status: data.get("status"),
          active: data.has("active"),
        };
        if (old) s.movies[s.movies.indexOf(old)] = m;
        else s.movies.push(m);
      });
    if (formId === "show-form")
      await transact((s) =>
        setShow(s, {
          id: crypto.randomUUID(),
          movieId: data.get("movie"),
          roomId: data.get("room"),
          startsAt: new Date(data.get("start")).getTime(),
          price: Number(data.get("price")),
          active: true,
          format: "2D LASER",
          language: "Phụ đề tiếng Việt",
        }),
      );
    if (form.dataset.adminCombo)
      await transact((s) => {
        const c = s.combos.find((x) => x.id === form.dataset.adminCombo),
          price = Number(data.get("price"));
        if (!Number.isInteger(price) || price < 1000 || price > 1000000)
          throw new Error("Giá combo không hợp lệ.");
        c.price = price;
        c.active = data.has("active");
      });
    document.querySelector("#modal")?.close();
    await refresh();
    renderAdmin();
    toast("Đã lưu thay đổi trên trình duyệt.");
  });
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state)
    work(async () => {
      await refresh();
      if (["seats", "combos", "checkout", "tickets", "admin"].includes(route))
        render();
    });
});
async function start() {
  app.innerHTML = `<div class="loading-screen"><a class="brand" href="#home">${logo}</a><p>Đang chuẩn bị buổi phim của bạn…</p></div>`;
  try {
    owner = ownerId();
    await refresh();
    parseRoute();
    if (route === "schedule") {
      ui.movie = params.get("movie") || "";
      ui.cinema = params.get("cinema") || "all";
      ui.day = params.get("day") || "";
    }
    if (route === "movies") {
      ui.collection = params.get("collection") || "all";
      ui.genre = params.get("genre") || "";
    }
    render();
  } catch (e) {
    app.innerHTML = `<div class="empty-state"><h1>Chưa thể mở Hoà Hoà Cinema</h1><p>${esc(e.message)}</p><p>Vui lòng bật quyền lưu dữ liệu cho website và tải lại trang.</p></div>`;
  }
}
start();
