import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  icon,
  snackArt,
  date,
  time,
  dateShort,
  statusText,
  statusOf,
} from "../ui-helpers.js";
import { money } from "../booking.js";
import { cinemas } from "../cinema-data.js";
import { useCinema } from "./context.jsx";
export { date, time, dateShort, statusText, statusOf, money };
export function imageUrl(value) {
  if (typeof value !== "string") return "";
  if (/^\/hoa-hoa-cinema\/media\/[a-f0-9]{16}\.jpg$/.test(value)) return value;
  try {
    return new URL(value).protocol === "https:" ? value : "";
  } catch {
    return "";
  }
}
// Only repository-authored SVG markup is used here; film/user data is rendered as React text.
export function Icon({ name, size = 20 }) {
  return (
    <span
      className="svg-icon"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon(name, size) }}
    />
  );
}
export function SnackArt({ type = "duo" }) {
  return (
    <span
      aria-hidden="true"
      dangerouslySetInnerHTML={{
        __html: snackArt(
          ["solo", "duo", "family", "popcorn"].includes(type) ? type : "duo",
        ),
      }}
    />
  );
}
export function Logo() {
  return (
    <>
      <span className="monogram" aria-hidden="true">
        H<span>H</span>
      </span>
      <span className="wordmark">
        HOÀ HOÀ<small>C I N E M A</small>
      </span>
    </>
  );
}
export function Header({ route }) {
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [route]);
  return (
    <>
      <a className="skip" href="#content">
        Đến nội dung chính
      </a>
      <header className="site-header">
        <a
          className="brand"
          href="#home"
          aria-label="Hoà Hoà Cinema, trang chủ"
        >
          <Logo />
        </a>
        <nav className="desktop-nav" aria-label="Điều hướng chính">
          {[
            ["home", "Khám phá"],
            ["movies", "Phim"],
            ["schedule", "Lịch chiếu"],
            ["cinemas", "Rạp & trải nghiệm"],
          ].map(([key, label]) => (
            <a
              key={key}
              href={`#${key}`}
              aria-current={route === key ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="icon-button" href="#movies" aria-label="Tìm kiếm phim">
            <Icon name="search" />
          </a>
          <a className="ticket-link" href="#tickets" aria-label="Vé của tôi">
            <Icon name="ticket" />
            <span>Vé của tôi</span>
          </a>
          <button
            className="icon-button mobile-menu"
            aria-label={menu ? "Đóng menu" : "Mở menu"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Icon name="menu" />
          </button>
        </div>
      </header>
      {menu && (
        <nav className="mobile-nav" aria-label="Điều hướng điện thoại">
          {[
            ["home", "Khám phá"],
            ["movies", "Phim"],
            ["schedule", "Lịch chiếu"],
            ["cinemas", "Rạp & trải nghiệm"],
            ["admin", "Dashboard"],
          ].map(([key, label]) => (
            <a key={key} href={`#${key}`} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <a className="brand" href="#home">
            <Logo />
          </a>
          <p>
            Để mỗi buổi phim
            <br />
            là một cuộc hẹn đáng nhớ.
          </p>
        </div>
        <div>
          <h3>Khám phá</h3>
          <a href="#movies">Thư viện phim</a>
          <a href="#schedule">Lịch chiếu</a>
          <a href="#cinemas">Rạp & trải nghiệm</a>
        </div>
        <div>
          <h3>Hoà Hoà Cinema</h3>
          <a href="#about">Về dự án & nguồn nội dung</a>
          <a href="#guide">Hướng dẫn đặt vé</a>
          <a href="#admin">Dashboard demo</a>
        </div>
        <div className="footer-note">
          <span className="eyebrow">ĐỒ ÁN NHÓM 7</span>
          <p>
            Chủ nhiệm: <strong>Phạm Phước Hòa</strong>
            <br />
            Thành viên: Phạm Tuấn Anh
          </p>
          <p className="fine">
            React.js · Node.js + Express.js
            <br />
            Thanh toán giả lập, không thu tiền.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} Hoà Hoà Cinema · Dự án học thuật độc lập
        </span>
        <a href="#about">Nguồn hình ảnh & điều kiện sử dụng</a>
      </div>
    </footer>
  );
}
export function Empty({
  title = "Suất chiếu chưa sẵn sàng",
  description = "Chọn một buổi phim khác để tiếp tục.",
  action = "Xem thư viện phim",
  href = "#movies",
}) {
  return (
    <div className="empty-state">
      <Icon name="film" size={40} />
      <h2>{title}</h2>
      <p>{description}</p>
      {action && (
        <a className="button" href={href}>
          {action}
        </a>
      )}
    </div>
  );
}
export function FilmCard({ movie: m }) {
  const { state, favorite } = useCinema();
  const saved = state.favorites.includes(m.id);
  return (
    <article className="film-card">
      <div className="poster-wrap">
        <a href={`#movie/${m.id}`} aria-label={`Chi tiết ${m.title}`}>
          <img
            src={imageUrl(m.poster)}
            alt={`Poster ${m.originalTitle}`}
            loading="lazy"
            decoding="async"
            width="500"
            height="750"
            onError={(e) => e.currentTarget.classList.add("image-unavailable")}
          />
          <span className="poster-fallback">{m.originalTitle}</span>
          <span className="poster-shade" />
        </a>
        <span className="age-label">{m.rating}</span>
        <button
          className={`favorite ${saved ? "is-favorite" : ""}`}
          data-favorite={m.id}
          aria-label={`${saved ? "Bỏ lưu" : "Lưu"} ${m.title}`}
          aria-pressed={saved}
          onClick={() => favorite(m.id)}
        >
          <Icon name="heart" size={18} />
        </button>
        <a className="card-book" href={`#schedule?movie=${m.id}`}>
          <Icon name="ticket" size={17} /> Chọn suất chiếu
        </a>
      </div>
      <div className="card-meta">
        {m.genre}
        <span>{m.duration} phút</span>
      </div>
      <h3>
        <a href={`#movie/${m.id}`}>{m.title}</a>
      </h3>
      <p className="original-title">
        {m.originalTitle} · {m.year}
      </p>
    </article>
  );
}
export function Modal({ label, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      id="modal"
      aria-label={label}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        className="modal-close icon-button"
        aria-label="Đóng"
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      {children}
    </dialog>
  );
}
export function Trailer({ movie, onClose }) {
  const [play, setPlay] = useState(false);
  const valid = /^[A-Za-z0-9_-]{11}$/.test(movie.trailerId);
  return (
    <Modal label={`Trailer ${movie.originalTitle}`} onClose={onClose}>
      <div className="trailer-modal">
        <span className="eyebrow">OFFICIAL / REFERENCE TRAILER</span>
        <h2>{movie.originalTitle}</h2>
        {valid ? (
          <div className="trailer-placeholder">
            {play ? (
              <iframe
                title={`Trailer ${movie.originalTitle}`}
                src={`https://www.youtube-nocookie.com/embed/${movie.trailerId}?autoplay=1`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <>
                <img src={imageUrl(movie.backdrop)} alt={movie.originalTitle} />
                <button className="button" onClick={() => setPlay(true)}>
                  <Icon name="play" /> Phát trailer trên YouTube
                </button>
              </>
            )}
          </div>
        ) : (
          <p>Phim mẫu chưa có trailer.</p>
        )}
        <p>Video do YouTube cung cấp. Chỉ tải trình phát khi bạn chọn phát.</p>
        {valid && (
          <a
            className="text-link"
            href={`https://www.youtube.com/watch?v=${movie.trailerId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Mở trailer trực tiếp trên YouTube
          </a>
        )}
      </div>
    </Modal>
  );
}
export function Steps({ current }) {
  return (
    <ol className="booking-steps" aria-label="Các bước đặt vé">
      {["Chọn ghế", "Bắp & nước", "Thanh toán", "Nhận vé"].map((s, i) => (
        <li
          key={s}
          className={i < current ? "complete" : i === current ? "current" : ""}
          aria-current={i === current ? "step" : undefined}
        >
          <span>{i < current ? <Icon name="check" size={14} /> : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function Summary({ booking: b, children }) {
  const now = useNow(),
    seconds = Math.max(0, Math.ceil((b.expiresAt - now) / 1000));
  return (
    <aside className="order-summary">
      <div className="summary-film">
        <img src={imageUrl(b.snapshot.poster)} alt="" width="72" height="105" />
        <div>
          <span className="eyebrow">BUỔI PHIM CỦA BẠN</span>
          <h2>{b.snapshot.movie}</h2>
          <p>{b.snapshot.format} · Phụ đề Việt</p>
        </div>
      </div>
      <div className="summary-details">
        <p>
          <span>Rạp chiếu</span>
          <strong>
            {cinemas.find((c) => c.id === b.snapshot.cinemaId)?.name}
          </strong>
        </p>
        <p>
          <span>Suất chiếu</span>
          <strong>
            {time(b.snapshot.startsAt)} · {date(b.snapshot.startsAt)}
          </strong>
        </p>
        <p>
          <span>Phòng / ghế</span>
          <strong>
            {b.snapshot.room} · {b.seats.join(", ")}
          </strong>
        </p>
      </div>
      <div className="price-lines">
        <p>
          <span>Vé ({b.seats.length})</span>
          <strong>{money(b.ticketTotal)}</strong>
        </p>
        {b.items.map((x) => (
          <p key={x.id}>
            <span>
              {x.name} × {x.quantity}
            </span>
            <strong>{money(x.price * x.quantity)}</strong>
          </p>
        ))}
        <p className="order-total">
          <span>Tổng cộng</span>
          <strong>{money(b.total)}</strong>
        </p>
      </div>
      <div className={`hold-clock ${seconds < 60 ? "urgent" : ""}`}>
        Thời gian giữ ghế{" "}
        <strong data-countdown={b.id}>
          {seconds
            ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
            : "Đã hết hạn"}
        </strong>
      </div>
      {children}
      <p className="summary-fine">Giá minh họa · Thanh toán mô phỏng</p>
    </aside>
  );
}
export function ComboCard({ combo: c, quantity, onChange }) {
  return (
    <article className="combo-card">
      {c.badge && <span className="combo-badge">{c.badge}</span>}
      <SnackArt type={c.icon} />
      <div className="combo-copy">
        <span className="eyebrow">{c.subtitle}</span>
        <h3>{c.name}</h3>
        <p>{c.description}</p>
        <div className="combo-bottom">
          <strong>{money(c.price)}</strong>
          <div
            className="quantity"
            role="group"
            aria-label={`Số lượng ${c.name}`}
          >
            <button
              disabled={!quantity}
              aria-label={`Giảm ${c.name}`}
              onClick={() => onChange(quantity - 1)}
            >
              <Icon name="minus" size={16} />
            </button>
            <output aria-live="polite">{quantity}</output>
            <button
              disabled={quantity >= 5}
              aria-label={`Tăng ${c.name}`}
              onClick={() => onChange(quantity + 1)}
            >
              <Icon name="plus" size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
export function QR({ id, size = 176 }) {
  const ref = useRef();
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(JSON.stringify({ type: "HHC_DEMO_ONLY", id }), {
      width: size,
      margin: 2,
    }).then((url) => {
      if (!active) return;
      const image = new Image();
      image.onload = () => {
        if (active) ref.current?.getContext("2d")?.drawImage(image, 0, 0);
      };
      image.src = url;
    });
    return () => {
      active = false;
    };
  }, [id, size]);
  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      data-qr={id}
      role="img"
      aria-label="Mã QR vé mô phỏng"
    />
  );
}
