import { useState } from "react";
import { cinemas, screeningDays } from "../cinema-data.js";
import { dayKey } from "../ui-helpers.js";
import { useCinema } from "./context.jsx";
import {
  FilmCard,
  Empty,
  Icon,
  SnackArt,
  imageUrl,
  date,
  time,
  money,
} from "./components.jsx";
export function Home({ onTrailer }) {
  const { state } = useCinema(),
    [hero, setHero] = useState(1),
    featured = state.movies.filter((m) => m.active).slice(0, 4),
    m = featured[hero % featured.length];
  if (!m)
    return (
      <section className="booking-section section-width">
        <h1>Hoà Hoà Cinema</h1>
        <Empty title="Thư viện đang được cập nhật" />
      </section>
    );
  return (
    <>
      <section className="hero" aria-label="Phim nổi bật">
        <img
          className="hero-image"
          src={imageUrl(m.backdrop)}
          alt={`Cảnh minh họa ${m.originalTitle}`}
          fetchPriority="high"
          decoding="async"
        />
        <div className="hero-vignette" />
        <div className="hero-content">
          <span className="hero-kicker">
            <i /> HOÀ HOÀ SPOTLIGHT
          </span>
          <div className="hero-tag">MÀN ẢNH LỚN. CẢM XÚC THẬT.</div>
          <h1>{m.originalTitle}</h1>
          <p className="hero-local-title">{m.title}</p>
          <div className="hero-meta">
            <span className="age-inline">{m.rating}</span>
            <span>{m.year}</span>
            <span>{m.duration} phút</span>
            <span>{m.genre}</span>
            <span className="format-badge">4K LASER</span>
          </div>
          <p className="hero-description">{m.description}</p>
          <div className="hero-buttons">
            <a className="button" href={`#schedule?movie=${m.id}`}>
              <Icon name="ticket" /> Đặt vé ngay
            </a>
            <button className="button glass" onClick={() => onTrailer(m)}>
              <Icon name="play" /> Xem trailer
            </button>
          </div>
          <p className="hero-demo">SUẤT CHIẾU MÔ PHỎNG · KHÔNG THU TIỀN THẬT</p>
        </div>
        <div className="hero-bottom">
          <div className="hero-pagination">
            {featured.map((x, i) => (
              <button
                key={x.id}
                className={i === hero ? "active" : ""}
                aria-label={`Phim nổi bật ${i + 1}: ${x.originalTitle}`}
                aria-pressed={i === hero}
                onClick={() => setHero(i)}
              >
                <span />
              </button>
            ))}
            <span>
              {String(hero + 1).padStart(2, "0")} /{" "}
              {String(featured.length).padStart(2, "0")}
            </span>
          </div>
          <a className="hero-detail" href={`#movie/${m.id}`}>
            Khám phá câu chuyện <Icon name="plus" size={17} />
          </a>
        </div>
      </section>
      <section className="quick-book section-width" aria-label="Đặt vé nhanh">
        <div className="quick-title">
          <Icon name="ticket" size={28} />
          <div>
            <small>CHỈ VÀI THAO TÁC</small>
            <strong>Hẹn một buổi phim</strong>
          </div>
        </div>
        <form
          id="quick-book"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            location.hash = `schedule?movie=${data.get("movie")}&cinema=${data.get("cinema")}`;
          }}
        >
          <label>
            Chọn phim
            <select name="movie" required>
              <option value="">Bạn muốn xem gì?</option>
              {state.movies
                .filter((m) => m.active && m.status === "now")
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Chọn rạp
            <select name="cinema">
              <option value="all">Tất cả rạp Hoà Hoà</option>
              {cinemas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="button">Tìm suất chiếu</button>
        </form>
      </section>
      <section className="section section-width">
        <div className="section-heading">
          <div>
            <span className="eyebrow">MỘT CHỖ NGỒI, NGÀN CẢM XÚC</span>
            <h2>
              Điện ảnh đang chờ bạn<span>.</span>
            </h2>
          </div>
          <a className="text-link" href="#movies">
            Tất cả {state.movies.filter((m) => m.active).length} phim
          </a>
        </div>
        <nav className="collection-tabs" aria-label="Bộ sưu tập trang chủ">
          <a href="#movies?collection=now">Đang mở suất demo</a>
          <a href="#movies?collection=soon">Sắp mở suất demo</a>
        </nav>
        <div className="film-grid">
          {state.movies
            .filter((m) => m.active && m.status === "now")
            .slice(0, 8)
            .map((m) => (
              <FilmCard key={m.id} movie={m} />
            ))}
        </div>
      </section>
      <section className="editorial-banner">
        <img
          src={imageUrl(featured[0].backdrop)}
          alt="Thế giới điện ảnh Dune"
        />
        <div className="editorial-shade" />
        <div className="section-width editorial-copy">
          <span className="eyebrow">HOÀ HOÀ SELECT</span>
          <h2>
            Có những câu chuyện
            <br />
            cần một <em>màn ảnh lớn.</em>
          </h2>
          <p>Từ những thiên hà xa xôi đến những xúc cảm gần gũi.</p>
          <a
            className="button outline"
            href="#movies?genre=Khoa%20h%E1%BB%8Dc%20vi%E1%BB%85n%20t%C6%B0%E1%BB%9Fng"
          >
            Khám phá tuyển phim
          </a>
        </div>
      </section>
      <section className="section section-width">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ĐIỆN ẢNH CHO MỌI CẢM XÚC</span>
            <h2>
              Một chút kỳ diệu<span>.</span>
            </h2>
          </div>
          <a href="#movies?genre=Hoạt%20hình">Xem bộ sưu tập</a>
        </div>
        <div className="film-grid">
          {state.movies
            .filter((m) => m.active && m.genre === "Hoạt hình")
            .slice(0, 6)
            .map((m) => (
              <FilmCard key={m.id} movie={m} />
            ))}
        </div>
      </section>
      <section className="experience-section section-width">
        <span className="eyebrow">TRẢI NGHIỆM HOÀ HOÀ</span>
        <h2>Cuộc hẹn bắt đầu từ những điều tinh tế.</h2>
        <div className="experience-grid">
          {[
            [
              "film",
              "Đắm chìm trong khung hình",
              "Không gian Laser và âm thanh đa chiều trong mô hình rạp.",
            ],
            [
              "bag",
              "Thêm vị ngon cho buổi phim",
              "Combo dành cho một mình, hai người hay cả gia đình.",
            ],
            [
              "ticket",
              "Chỗ ngồi luôn sẵn trong tay",
              "Chọn ghế trực quan và lưu vé QR.",
            ],
          ].map(([icon, title, body]) => (
            <article key={icon}>
              <Icon name={icon} size={32} />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="closing-section">
        <span className="eyebrow">CHÚNG MÌNH HẸN NHAU Ở RẠP.</span>
        <h2>
          Màn hình tắt.
          <br />
          <em>Cảm xúc còn ở lại.</em>
        </h2>
        <a className="button" href="#schedule">
          Chọn buổi phim của bạn
        </a>
      </section>
    </>
  );
}
const normalize = (value) =>
  value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d");
export function Movies({ params }) {
  const { state } = useCinema(),
    [query, setQuery] = useState(""),
    [genre, setGenre] = useState(params.get("genre") || ""),
    [collection, setCollection] = useState(params.get("collection") || "all"),
    [sort, setSort] = useState("featured");
  let list = state.movies.filter(
    (m) =>
      m.active &&
      normalize(`${m.title} ${m.originalTitle} ${m.director}`).includes(
        normalize(query),
      ) &&
      (!genre || m.genre === genre) &&
      (collection === "all" ||
        (collection === "favorites"
          ? state.favorites.includes(m.id)
          : m.status === collection)),
  );
  list = [...list];
  if (sort === "year") list.sort((a, b) => b.year - a.year);
  if (sort === "name")
    list.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  if (sort === "duration") list.sort((a, b) => a.duration - b.duration);
  return (
    <>
      <section className="page-intro section-width">
        <span className="eyebrow">MỖI BỘ PHIM, MỘT THẾ GIỚI</span>
        <h1>
          Tìm câu chuyện <em>của bạn.</em>
        </h1>
        <p>Tuyển chọn phim thật cho những buổi chiếu mô phỏng.</p>
      </section>
      <section className="section-width catalog-section">
        <div className="catalog-toolbar">
          <div className="catalog-tabs">
            {[
              ["all", "Tất cả"],
              ["now", "Đang mở suất demo"],
              ["soon", "Sắp mở suất demo"],
              ["favorites", "Đã lưu"],
            ].map(([key, label]) => (
              <button
                key={key}
                className={collection === key ? "active" : ""}
                aria-pressed={collection === key}
                onClick={() => setCollection(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="catalog-controls">
            <label className="input-icon">
              <Icon name="search" />
              <input
                id="catalog-search"
                type="search"
                aria-label="Tìm tên phim hoặc đạo diễn"
                placeholder="Tên phim hoặc đạo diễn…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              <span className="sr-only">Thể loại</span>
              <select
                id="genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
              >
                <option value="">Mọi thể loại</option>
                {[...new Set(state.movies.map((m) => m.genre))].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Sắp xếp</span>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Tuyển chọn</option>
                <option value="year">Năm mới nhất</option>
                <option value="name">Tên A–Z</option>
                <option value="duration">Thời lượng</option>
              </select>
            </label>
          </div>
        </div>
        <div className="catalog-result">
          <p id="result-count" aria-live="polite">
            {list.length} phim trong bộ sưu tập
          </p>
          <button
            className="text-link"
            onClick={() => {
              setQuery("");
              setGenre("");
              setCollection("all");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
        <div className="film-grid" id="catalog-grid">
          {list.map((m) => (
            <FilmCard key={m.id} movie={m} />
          ))}
        </div>
        {!list.length && (
          <Empty
            title="Chưa tìm thấy phim"
            description="Thử từ khóa hoặc bộ lọc khác."
            action=""
          />
        )}
      </section>
    </>
  );
}
export function Movie({ id, onTrailer }) {
  const { state, favorite } = useCinema(),
    m = state.movies.find((m) => m.id === id && m.active);
  if (!m) return <NotFound />;
  const saved = state.favorites.includes(id);
  return (
    <>
      <section className="detail-hero">
        <img
          className="detail-backdrop"
          src={imageUrl(m.backdrop)}
          alt={`Minh họa ${m.originalTitle}`}
        />
        <div className="detail-gradient" />
        <div className="detail-content section-width">
          <img
            className="detail-poster"
            src={imageUrl(m.poster)}
            alt={`Poster ${m.originalTitle}`}
            width="500"
            height="750"
          />
          <div className="detail-copy">
            <a className="breadcrumb" href="#movies">
              Thư viện phim / {m.genre}
            </a>
            <span className="eyebrow">HOÀ HOÀ CINEMA PRESENTS</span>
            <h1>{m.title}</h1>
            <p className="detail-original">{m.originalTitle}</p>
            <div className="hero-meta">
              <span className="age-inline">{m.rating}</span>
              <span>{m.year}</span>
              <span>{m.duration} phút</span>
              <span>{m.genre}</span>
            </div>
            <p>{m.description}</p>
            <div className="hero-buttons">
              {m.status === "now" ? (
                <a className="button" href={`#schedule?movie=${id}`}>
                  <Icon name="ticket" /> Chọn suất chiếu
                </a>
              ) : (
                <button className="button" onClick={() => favorite(id)}>
                  {saved ? "Đã lưu phim" : "Lưu để xem sau"}
                </button>
              )}
              <button className="button glass" onClick={() => onTrailer(m)}>
                <Icon name="play" /> Xem trailer
              </button>
              <button
                className={`icon-button favorite-detail ${saved ? "is-favorite" : ""}`}
                aria-label={`${saved ? "Bỏ lưu" : "Lưu"} phim`}
                aria-pressed={saved}
                onClick={() => favorite(id)}
              >
                <Icon name="heart" />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="section-width film-information">
        <div>
          <h2>Câu chuyện phía sau khung hình</h2>
          <p>{m.description}</p>
          <p className="muted">
            Phim được tuyển chọn cho thư viện mô phỏng. Độ tuổi là hướng dẫn
            minh họa.
          </p>
          {/^https:\/\//.test(m.source) && (
            <a
              className="text-link"
              href={m.source}
              target="_blank"
              rel="noopener noreferrer"
            >
              Xem thông tin trên TMDB
            </a>
          )}
        </div>
        <dl>
          <div>
            <dt>Đạo diễn</dt>
            <dd>{m.director}</dd>
          </div>
          <div>
            <dt>Diễn viên</dt>
            <dd>{m.cast.join(" · ")}</dd>
          </div>
          <div>
            <dt>Năm phát hành</dt>
            <dd>{m.year}</dd>
          </div>
        </dl>
      </section>
      <section className="section section-width">
        <h2>Có thể bạn sẽ thích.</h2>
        <div className="film-grid">
          {state.movies
            .filter((x) => x.active && x.id !== id && x.genre === m.genre)
            .slice(0, 6)
            .map((x) => (
              <FilmCard key={x.id} movie={x} />
            ))}
        </div>
      </section>
    </>
  );
}
export function Schedule({ params, onTrailer }) {
  const { state } = useCinema(),
    active = state.movies.filter((m) => m.active && m.status === "now"),
    [movie, setMovie] = useState(params.get("movie") || active[0]?.id),
    [cinema, setCinema] = useState(params.get("cinema") || "all"),
    [chosenDay, setDay] = useState(params.get("day") || "");
  const m = active.find((m) => m.id === movie) || active[0];
  if (!m)
    return (
      <section className="booking-section section-width">
        <h1>Lịch chiếu</h1>
        <Empty title="Chưa có phim đang mở suất" />
      </section>
    );
  const roomBy = (id) => state.rooms.find((r) => r.id === id),
    days = screeningDays(),
    available = state.shows
      .filter(
        (s) =>
          s.movieId === m.id &&
          s.active &&
          roomBy(s.roomId)?.active &&
          s.startsAt > Date.now() &&
          (cinema === "all" || roomBy(s.roomId).cinemaId === cinema),
      )
      .sort((a, b) => a.startsAt - b.startsAt),
    day = chosenDay || dayKey(available[0]?.startsAt || days[0]),
    shows = available.filter((s) => dayKey(s.startsAt) === day);
  return (
    <>
      <section className="page-intro compact-intro section-width">
        <span className="eyebrow">DÀNH MỘT KHOẢNG THỜI GIAN CHO ĐIỆN ẢNH</span>
        <h1>
          Lên lịch cho <em>cảm xúc.</em>
        </h1>
        <p>Suất chiếu, rạp và giá vé dưới đây phục vụ trải nghiệm mô phỏng.</p>
      </section>
      <section className="section-width schedule-section">
        <div className="schedule-filters">
          <label>
            Phim của bạn
            <select
              id="schedule-movie"
              value={m.id}
              onChange={(e) => {
                setMovie(e.target.value);
                setDay("");
              }}
            >
              {active.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Rạp chiếu
            <select
              id="schedule-cinema"
              value={cinema}
              onChange={(e) => {
                setCinema(e.target.value);
                setDay("");
              }}
            >
              <option value="all">Tất cả rạp Hoà Hoà</option>
              {cinemas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="schedule-body">
          <aside className="schedule-movie">
            <img src={imageUrl(m.poster)} alt={`Poster ${m.originalTitle}`} />
            <span className="age-inline">{m.rating}</span>
            <h2>{m.title}</h2>
            <p>
              {m.genre} · {m.duration} phút
            </p>
            <button className="text-link" onClick={() => onTrailer(m)}>
              Xem trailer
            </button>
          </aside>
          <div className="schedule-right">
            <div className="date-strip" role="group" aria-label="Ngày chiếu">
              {days.map((d, i) => (
                <button
                  key={dayKey(d)}
                  data-day={dayKey(d)}
                  className={day === dayKey(d) ? "selected" : ""}
                  aria-pressed={day === dayKey(d)}
                  onClick={() => setDay(dayKey(d))}
                >
                  <span>
                    {i === 0
                      ? "Hôm nay"
                      : i === 1
                        ? "Ngày mai"
                        : d.toLocaleDateString("vi-VN", { weekday: "short" })}
                  </span>
                  <strong>{d.getDate()}</strong>
                  <small>Tháng {d.getMonth() + 1}</small>
                </button>
              ))}
            </div>
            <div className="screening-list">
              {cinemas
                .filter((c) =>
                  shows.some((s) => roomBy(s.roomId).cinemaId === c.id),
                )
                .map((c) => (
                  <article key={c.id} className="cinema-show-card">
                    <div className="cinema-show-title">
                      <Icon name="location" size={23} />
                      <div>
                        <h3>{c.name}</h3>
                        <p>{c.area}</p>
                      </div>
                      <span className="format-badge">
                        {c.feature.split(" · ")[0]}
                      </span>
                    </div>
                    <div className="show-buttons">
                      {shows
                        .filter((s) => roomBy(s.roomId).cinemaId === c.id)
                        .map((s) => (
                          <a
                            key={s.id}
                            className="showtime"
                            data-show={s.id}
                            href={`#seats/${encodeURIComponent(s.id)}`}
                          >
                            <strong>{time(s.startsAt)}</strong>
                            <span>
                              {s.format} · {roomBy(s.roomId).name}
                            </span>
                            <small>Từ {money(s.price)}</small>
                          </a>
                        ))}
                    </div>
                  </article>
                ))}
              {!shows.length && (
                <Empty
                  title="Chưa có suất phù hợp"
                  description="Chọn ngày hoặc rạp khác để tìm buổi phim của bạn."
                  action=""
                />
              )}
            </div>
            <div className="schedule-note">
              <Icon name="shield" />
              <span>
                Chọn ghế ở bước tiếp theo. Giá được hiển thị rõ trước khi xác
                nhận.
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
export function Cinemas() {
  const { state } = useCinema();
  return (
    <>
      <section className="page-intro section-width">
        <span className="eyebrow">YOUR SPACE FOR CINEMA</span>
        <h1>
          Bước vào một
          <br />
          <em>thế giới khác.</em>
        </h1>
        <p>Ba không gian rạp mô phỏng cho đồ án Hoà Hoà Cinema.</p>
      </section>
      <section className="section-width cinema-grid">
        {cinemas.map((c, i) => (
          <article key={c.id} className="venue-card">
            <div className={`venue-visual venue-${i}`}>
              <div className="venue-screen" />
              <div className="venue-seats">
                {Array.from({ length: 24 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              <span>{c.feature}</span>
            </div>
            <div className="venue-copy">
              <span className="eyebrow">{c.area}</span>
              <h2>{c.name}</h2>
              <p>{c.description}</p>
              <div className="venue-tags">
                <span>4 phòng chiếu</span>
                <span>Ghế VIP / ghế đôi</span>
              </div>
              <a
                className="button outline full"
                href={`#schedule?cinema=${c.id}`}
              >
                Xem lịch tại rạp
              </a>
            </div>
          </article>
        ))}
      </section>
      <section className="section section-width">
        <h2>Vị ngon đi cùng cảm xúc.</h2>
        <div className="combo-showcase">
          {state.combos
            .filter((c) => c.active !== false)
            .map((c) => (
              <article key={c.id}>
                <SnackArt type={c.icon} />
                <h3>{c.name}</h3>
                <p>{c.description}</p>
                <strong>{money(c.price)}</strong>
              </article>
            ))}
        </div>
      </section>
    </>
  );
}
export function About() {
  const { state, offline } = useCinema();
  return (
    <section className="section-width legal-page">
      <span className="eyebrow">ĐỒ ÁN NHÓM 7</span>
      <h1>Về Hoà Hoà Cinema.</h1>
      <h2>Chủ nhiệm: Phạm Phước Hòa</h2>
      <p>
        Thành viên: Phạm Tuấn Anh. Dự án học thuật độc lập, không dùng tài
        nguyên TTTM-app.
      </p>
      <h2>Công nghệ triển khai</h2>
      <p>
        Frontend React.js, backend Node.js + Express.js.{" "}
        {offline
          ? "Đang xem bản frontend offline trên trình duyệt; không kết nối Express."
          : "Đang kết nối Express API; máy chủ xử lý đặt vé và giữ ghế."}
      </p>
      <h2>Nguồn nội dung và hình ảnh</h2>
      <p>
        35 phim thật với thông tin tham khảo TMDB. Tóm tắt tiếng Việt do dự án
        biên soạn. Hình ảnh thuộc chủ sở hữu phim, không thuộc giấy phép MIT của
        mã nguồn. Tư liệu được dùng tham khảo phi thương mại cho đồ án; không
        tuyên bố quyền chiếu hoặc phát hành thương mại.
      </p>
      <p>
        Một số phông nền là ảnh poster cắt khung. Trailer được nhúng/liên kết
        YouTube sau khi người xem chọn phát. Lịch, giá, địa điểm, phân loại tuổi
        và thanh toán đều mô phỏng. Vé QR không có giá trị vào rạp.
      </p>
      <div className="credits-grid">
        {state.movies.map((m) => (
          <article key={m.id}>
            <h3>
              {m.originalTitle} ({m.year})
            </h3>
            <p>
              {m.backdropType === "poster-crop"
                ? "Phông nền cắt từ poster"
                : "Poster và backdrop"}
            </p>
            <a
              href={m.source || "#movies"}
              target="_blank"
              rel="noopener noreferrer"
            >
              Thông tin TMDB
            </a>{" "}
            ·{" "}
            <a
              href={m.posterSource || m.poster}
              target="_blank"
              rel="noopener noreferrer"
            >
              Nguồn poster
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Guide() {
  return (
    <section className="section-width legal-page">
      <span className="eyebrow">HƯỚNG DẪN</span>
      <h1>Một cuộc hẹn, bốn bước.</h1>
      {[
        [
          "Chọn phim và ghế",
          "Chọn ngày, rạp, suất và tối đa 8 ghế. Giữ chỗ trong 5 phút.",
        ],
        ["Thêm bắp nước", "Chọn combo và kiểm tra tổng tiền mô phỏng."],
        [
          "Thanh toán giả lập",
          "Chọn phương thức, thử giao dịch thành công hoặc bị từ chối. Không nhập thông tin thanh toán thật.",
        ],
        ["Nhận vé QR", "Tải mã QR, in vé demo hoặc mở lại trong Vé của tôi."],
      ].map(([t, d], i) => (
        <article className="admin-panel" key={t}>
          <h2>
            {i + 1}. {t}
          </h2>
          <p>{d}</p>
        </article>
      ))}
    </section>
  );
}
export function NotFound() {
  return (
    <section className="section-width booking-section">
      <h1>Trang chưa sẵn sàng.</h1>
      <Empty title="Tìm một buổi phim khác" />
    </section>
  );
}
