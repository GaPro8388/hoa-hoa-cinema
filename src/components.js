import {
  esc,
  safeImage,
  icon,
  snackArt,
  date,
  time,
  statusText,
  statusOf,
} from "./ui-helpers.js";
import { money } from "./booking.js";
import { cinemas } from "./cinema-data.js";
export const logo = `<span class="monogram" aria-hidden="true">H<span>H</span></span><span class="wordmark">HOÀ HOÀ<small>C I N E M A</small></span>`;
export function filmCard(m, { favorite = false, compact = false } = {}) {
  return `<article class="film-card ${compact ? "compact" : ""}"><div class="poster-wrap"><a href="#movie/${m.id}" aria-label="Chi tiết ${esc(m.title)}"><img src="${safeImage(m.poster)}" alt="Poster ${esc(m.originalTitle)}" loading="lazy" decoding="async" width="500" height="750"><span class="poster-fallback">${esc(m.originalTitle)}</span><span class="poster-shade"></span></a><span class="age-label">${esc(m.rating)}</span><button class="favorite ${favorite ? "is-favorite" : ""}" data-favorite="${m.id}" aria-label="${favorite ? "Bỏ lưu" : "Lưu"} ${esc(m.title)}" aria-pressed="${favorite}">${icon("heart", 18)}</button><a href="#schedule?movie=${m.id}" class="card-book">${icon("ticket", 17)} Chọn suất chiếu</a></div><div class="card-meta">${esc(m.genre)}<span>${m.duration} phút</span></div><h3><a href="#movie/${m.id}">${esc(m.title)}</a></h3><p class="original-title">${esc(m.originalTitle)} · ${m.year}</p></article>`;
}
export function header(route) {
  return `<a class="skip" href="#content">Đến nội dung chính</a><header class="site-header"><a class="brand" href="#home" aria-label="Hoà Hoà Cinema, trang chủ">${logo}</a><nav class="desktop-nav" aria-label="Điều hướng chính">${[
    ["home", "Khám phá"],
    ["movies", "Phim"],
    ["schedule", "Lịch chiếu"],
    ["cinemas", "Rạp & trải nghiệm"],
  ]
    .map(
      ([key, text]) =>
        `<a href="#${key}" ${route === key ? 'aria-current="page"' : ""}>${text}</a>`,
    )
    .join(
      "",
    )}</nav><div class="header-actions"><button class="icon-button" data-search aria-label="Tìm kiếm phim">${icon("search")}</button><a class="ticket-link" href="#tickets">${icon("ticket")}<span>Vé của tôi</span></a><button class="icon-button mobile-menu" data-menu aria-label="Mở menu">${icon("menu")}</button></div></header>`;
}
export function footer() {
  return `<footer class="site-footer"><div class="footer-top"><div><a class="brand" href="#home">${logo}</a><p>Để mỗi buổi phim<br>là một cuộc hẹn đáng nhớ.</p></div><div><h3>Khám phá</h3><a href="#movies">Thư viện phim</a><a href="#schedule">Lịch chiếu</a><a href="#cinemas">Rạp & trải nghiệm</a></div><div><h3>Hoà Hoà Cinema</h3><a href="#about">Về dự án & nguồn nội dung</a><a href="#guide">Hướng dẫn đặt vé</a><a href="#admin">Dashboard demo</a></div><div class="footer-note"><span class="eyebrow">ĐỒ ÁN NHÓM 7</span><p>Chủ nhiệm: <strong>Phạm Phước Hòa</strong><br>Thành viên: Phạm Tuấn Anh</p><p class="fine">Phim thật · Lịch chiếu mô phỏng<br>Thanh toán giả lập, không thu tiền.</p></div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} Hoà Hoà Cinema · Dự án học thuật độc lập</span><a href="#about">Nguồn hình ảnh & điều kiện sử dụng</a><span>Crafted for the big screen.</span></div></footer>`;
}
export function steps(current) {
  return `<ol class="booking-steps" aria-label="Các bước đặt vé">${["Chọn ghế", "Bắp & nước", "Thanh toán", "Nhận vé"].map((s, i) => `<li class="${i < current ? "complete" : i === current ? "current" : ""}" ${i === current ? 'aria-current="step"' : ""}><span>${i < current ? icon("check", 14) : i + 1}</span>${s}</li>`).join("")}</ol>`;
}
export function bookingSummary(b, { button = "", countdown = true } = {}) {
  const c = cinemas.find((c) => c.id === b.snapshot.cinemaId);
  return `<aside class="order-summary"><div class="summary-film"><img src="${safeImage(b.snapshot.poster)}" alt="" width="72" height="105"><div><span class="eyebrow">BUỔI PHIM CỦA BẠN</span><h2>${esc(b.snapshot.movie)}</h2><p>${esc(b.snapshot.format)} · Phụ đề Việt</p></div></div><div class="summary-details"><p><span>Rạp chiếu</span><strong>${esc(c?.name || "Hoà Hoà Cinema")}</strong></p><p><span>Suất chiếu</span><strong>${time(b.snapshot.startsAt)} · ${date(b.snapshot.startsAt)}</strong></p><p><span>Phòng / ghế</span><strong>${esc(b.snapshot.room)} · ${b.seats.join(", ")}</strong></p></div><div class="price-lines"><p><span>Vé (${b.seats.length})</span><strong>${money(b.ticketTotal)}</strong></p>${b.items.map((x) => `<p><span>${esc(x.name)} × ${x.quantity}</span><strong>${money(x.price * x.quantity)}</strong></p>`).join("")}<p class="order-total"><span>Tổng cộng</span><strong>${money(b.total)}</strong></p></div>${countdown ? `<div class="hold-clock">${icon("clock", 16)} Thời gian giữ ghế <strong data-countdown="${b.id}"></strong></div>` : ""}${button}<p class="summary-fine">Giá minh họa · Thanh toán mô phỏng</p></aside>`;
}
export function comboCard(c, quantity = 0) {
  return `<article class="combo-card">${c.badge ? `<span class="combo-badge">${esc(c.badge)}</span>` : ""}${snackArt(c.icon)}<div class="combo-copy"><span class="eyebrow">${esc(c.subtitle)}</span><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><div class="combo-bottom"><strong>${money(c.price)}</strong><div class="quantity" role="group" aria-label="Số lượng ${esc(c.name)}"><button data-combo="${c.id}" data-delta="-1" aria-label="Giảm ${esc(c.name)}" ${quantity === 0 ? "disabled" : ""}>${icon("minus", 16)}</button><output aria-live="polite">${quantity}</output><button data-combo="${c.id}" data-delta="1" aria-label="Tăng ${esc(c.name)}" ${quantity >= 5 ? "disabled" : ""}>${icon("plus", 16)}</button></div></div></div></article>`;
}
export function ticketCard(b) {
  const c = cinemas.find((c) => c.id === b.snapshot.cinemaId);
  return `<article class="ticket-card"><img class="ticket-poster" src="${safeImage(b.snapshot.poster)}" alt="Poster ${esc(b.snapshot.movie)}" loading="lazy"><div class="ticket-copy"><span class="status ${statusOf(b)}">${statusText(b)}</span><h2>${esc(b.snapshot.movie)}</h2><p>${esc(c?.name)} · ${esc(b.snapshot.room)}</p><p>${time(b.snapshot.startsAt)} · ${date(b.snapshot.startsAt)}</p><p>Ghế <strong>${b.seats.join(", ")}</strong> · ${money(b.total)}</p><a class="button ${b.status === "confirmed" ? "outline" : ""} small" href="#${b.status === "confirmed" ? "ticket" : "checkout"}/${b.id}">${b.status === "confirmed" ? "Xem vé & mã QR" : statusOf(b) === "held" ? "Tiếp tục đặt vé" : "Xem chi tiết"}</a></div>${b.status === "confirmed" ? `<div class="mini-qr"><canvas data-qr="${b.id}" aria-label="QR vé demo"></canvas><small>VÉ MÔ PHỎNG</small></div>` : ""}</article>`;
}
