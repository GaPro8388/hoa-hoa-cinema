import { useState } from "react";
import { cinema } from "../services/cinema.js";
import { cinemas } from "../cinema-data.js";
import { useCinema } from "./context.jsx";
import {
  Modal,
  SnackArt,
  Icon,
  imageUrl,
  dateShort,
  time,
  money,
  statusOf,
  statusText,
} from "./components.jsx";
const nav = [
  ["overview", "Tổng quan", "grid"],
  ["movies", "Phim", "film"],
  ["shows", "Suất chiếu", "calendar"],
  ["bookings", "Đơn đặt vé", "ticket"],
  ["combos", "Combo", "bag"],
  ["rooms", "Phòng chiếu", "location"],
];
export function Admin() {
  const {
      state,
      session,
      setSession,
      offline,
      run,
      refresh,
      command,
      notify,
      busy,
    } = useCinema(),
    [tab, setTab] = useState("overview"),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(null);
  async function save(action, payload) {
    const result = await command(action, payload);
    setModal(null);
    notify(
      offline
        ? "Đã lưu thay đổi trên trình duyệt."
        : "Đã lưu thay đổi trên máy chủ Express.",
    );
    return result;
  }
  if (!session.admin)
    return (
      <section className="section-width booking-section">
        <div className="admin-panel login-panel">
          <span className="eyebrow">HOÀ HOÀ STUDIO · EXPRESS API</span>
          <h1>Đăng nhập quản trị</h1>
          <p>
            Chỉ người có mật khẩu quản trị máy chủ mới thay đổi được danh mục và
            xem toàn bộ đơn.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const password = new FormData(e.currentTarget).get("password");
              run(async () => {
                const result = await cinema.login(password);
                setSession((s) => ({ ...s, ...result }));
                await refresh();
              });
            }}
          >
            <label>
              Mật khẩu quản trị
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button className="button" disabled={busy}>
              Đăng nhập
            </button>
          </form>
          <p className="muted fine">
            Mật khẩu được cấu hình riêng trên máy chủ, không nằm trong mã giao
            diện.
          </p>
        </div>
      </section>
    );
  const match = (text) =>
      String(text)
        .toLocaleLowerCase("vi")
        .includes(query.toLocaleLowerCase("vi")),
    movie = (id) => state.movies.find((m) => m.id === id),
    room = (id) => state.rooms.find((r) => r.id === id),
    confirmed = state.bookings.filter((b) => b.status === "confirmed"),
    total = confirmed.reduce((n, b) => n + b.total, 0);
  return (
    <>
      <section className="admin-shell">
        <aside className="admin-sidebar">
          <span className="eyebrow">HOÀ HOÀ STUDIO</span>
          <h2>
            Dashboard<span>.</span>
          </h2>
          <nav aria-label="Điều hướng quản trị">
            {nav.map(([key, label, icon]) => (
              <button
                key={key}
                className={tab === key ? "active" : ""}
                aria-current={tab === key ? "page" : undefined}
                onClick={() => {
                  setTab(key);
                  setModal(null);
                  setQuery("");
                }}
              >
                <Icon name={icon} size={18} />
                {label}
              </button>
            ))}
          </nav>
          <div className="admin-sidebar-note">
            <Icon name="shield" size={22} />
            <strong>
              {offline ? "Không gian thực hành" : "Quản trị đã xác thực"}
            </strong>
            <p>
              {offline
                ? "Dashboard offline, dữ liệu trên trình duyệt."
                : "Dữ liệu chung trên Express. Quyền quản trị được kiểm tra ở API."}
            </p>
          </div>
          {!offline && (
            <button
              className="text-link"
              onClick={() =>
                run(async () => {
                  await cinema.logout();
                  setSession((s) => ({ ...s, admin: false }));
                  await refresh();
                })
              }
            >
              Đăng xuất
            </button>
          )}
          <a className="text-link" href="#home">
            Về website
          </a>
        </aside>
        <div className="admin-main">
          <div className="admin-topline">
            <div>
              <span className="eyebrow">NHÓM 7 · HỆ THỐNG MÔ PHỎNG</span>
              <h1>{nav.find((n) => n[0] === tab)[1]}</h1>
            </div>
            <label className="input-icon admin-search">
              <Icon name="search" size={18} />
              <input
                id="admin-search"
                aria-label="Tìm trong Dashboard"
                placeholder="Tìm phim, đơn vé…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="admin-banner">
            <Icon name="shield" size={18} />
            {offline
              ? "Mọi thay đổi chỉ lưu trên trình duyệt này."
              : "Đã kết nối Node.js + Express. Đơn đặt và danh mục được lưu ở máy chủ."}{" "}
            Không có doanh thu thật.
          </div>
          {tab === "overview" && (
            <>
              <div className="admin-stats">
                {[
                  ["Tổng mô phỏng", money(total), "Không thu tiền thật"],
                  [
                    "Ghế đã xác nhận",
                    confirmed.reduce((n, b) => n + b.seats.length, 0),
                    "Từ các vé mô phỏng",
                  ],
                  [
                    "Phim trong thư viện",
                    state.movies.length,
                    "Dữ liệu tham khảo",
                  ],
                  [
                    "Đang giữ chỗ",
                    state.bookings.filter((b) => statusOf(b) === "held").length,
                    "Giữ chỗ còn hiệu lực",
                  ],
                ].map(([label, value, desc]) => (
                  <article key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                    <small>{desc}</small>
                  </article>
                ))}
              </div>
              <div className="admin-chart-grid">
                <section className="admin-panel">
                  <h2>Hoạt động theo rạp</h2>
                  <div className="bar-chart">
                    {cinemas.map((c) => {
                      const value = confirmed
                        .filter((b) => b.snapshot.cinemaId === c.id)
                        .reduce((n, b) => n + b.total, 0);
                      return (
                        <div className="chart-row" key={c.id}>
                          <div>
                            <span>{c.name}</span>
                            <strong>{money(value)}</strong>
                          </div>
                          <div className="chart-track">
                            <i
                              style={{
                                width: `${Math.max(2, total ? (value / total) * 100 : 0)}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
                <section className="admin-panel">
                  <h2>Trạng thái hệ thống</h2>
                  <ul className="system-status">
                    <li>
                      <span>Frontend</span>
                      <strong>React.js</strong>
                    </li>
                    <li>
                      <span>Backend</span>
                      <strong>
                        {offline
                          ? "Chưa kết nối (offline)"
                          : "Node.js + Express.js"}
                      </strong>
                    </li>
                    <li>
                      <span>Lưu trữ</span>
                      <strong>{offline ? "IndexedDB" : state.storage}</strong>
                    </li>
                    <li>
                      <span>Thanh toán</span>
                      <strong>Mô phỏng</strong>
                    </li>
                    <li>
                      <span>Chủ nhiệm</span>
                      <strong>Phạm Phước Hòa</strong>
                    </li>
                    <li>
                      <span>Phòng đang mở</span>
                      <strong>
                        {state.rooms.filter((r) => r.active).length}
                      </strong>
                    </li>
                  </ul>
                </section>
              </div>
              <section className="admin-panel">
                <h2>Đơn gần đây</h2>
                <BookingTable bookings={state.bookings.slice(-6).reverse()} />
              </section>
            </>
          )}
          {tab === "movies" && (
            <section className="admin-panel">
              <div className="panel-heading">
                <h2>Thư viện phim ({state.movies.length})</h2>
                <button
                  className="button small"
                  data-edit-movie="new"
                  onClick={() => setModal({ type: "movie" })}
                >
                  Thêm phim mẫu
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Phim</th>
                      <th>Thể loại</th>
                      <th>Thời lượng</th>
                      <th>Trạng thái</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.movies
                      .filter((m) => match(`${m.title} ${m.originalTitle}`))
                      .map((m) => (
                        <tr key={m.id}>
                          <td>
                            <div className="table-movie">
                              <img
                                src={imageUrl(m.poster)}
                                alt=""
                                loading="lazy"
                              />
                              <div>
                                <strong>{m.title}</strong>
                                <small>
                                  {m.year} · {m.originalTitle}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>{m.genre}</td>
                          <td>{m.duration} phút</td>
                          <td>
                            <span
                              className={`status ${m.active ? "confirmed" : "cancelled"}`}
                            >
                              {m.active ? "Đang hiển thị" : "Đã ẩn"}
                            </span>
                          </td>
                          <td>
                            <button
                              className="text-link"
                              data-edit-movie={m.id}
                              onClick={() =>
                                setModal({ type: "movie", movie: m })
                              }
                            >
                              Chỉnh sửa
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {tab === "shows" && (
            <section className="admin-panel">
              <div className="panel-heading">
                <h2>Lịch chiếu sắp tới</h2>
                <button
                  className="button small"
                  onClick={() => setModal({ type: "show" })}
                >
                  Thêm suất
                </button>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Phim</th>
                      <th>Rạp / phòng</th>
                      <th>Ngày giờ</th>
                      <th>Giá thường</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.shows
                      .filter(
                        (s) =>
                          s.startsAt > Date.now() &&
                          match(movie(s.movieId)?.title),
                      )
                      .sort((a, b) => a.startsAt - b.startsAt)
                      .slice(0, 80)
                      .map((s) => (
                        <tr key={s.id}>
                          <td>
                            <strong>{movie(s.movieId)?.title}</strong>
                          </td>
                          <td>
                            {
                              cinemas.find(
                                (c) => c.id === room(s.roomId)?.cinemaId,
                              )?.name
                            }
                            <small>{room(s.roomId)?.name}</small>
                          </td>
                          <td>
                            {dateShort(s.startsAt)} · {time(s.startsAt)}
                          </td>
                          <td>{money(s.price)}</td>
                          <td>
                            <button
                              className={`status-button ${s.active ? "confirmed" : "cancelled"}`}
                              disabled={busy}
                              onClick={() =>
                                run(() =>
                                  save("admin.show.toggle", { id: s.id }),
                                )
                              }
                            >
                              {s.active ? "Đóng bán" : "Mở bán"}
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <p className="fine muted">
                Hiển thị tối đa 80 suất gần nhất. Tìm kiếm để lọc theo phim.
              </p>
            </section>
          )}
          {tab === "bookings" && (
            <section className="admin-panel">
              <h2>Đơn đặt vé ({state.bookings.length})</h2>
              <BookingTable
                bookings={state.bookings
                  .filter((b) => match(`${b.id} ${b.snapshot.movie}`))
                  .slice()
                  .reverse()}
              />
            </section>
          )}
          {tab === "combos" && (
            <div className="admin-combos">
              {state.combos.map((c) => (
                <ComboForm
                  key={`${c.id}-${c.price}-${c.active}`}
                  combo={c}
                  save={save}
                />
              ))}
            </div>
          )}
          {tab === "rooms" && (
            <div className="admin-room-grid">
              {state.rooms.map((r) => (
                <article key={r.id} className="admin-panel">
                  <span className="eyebrow">
                    {cinemas.find((c) => c.id === r.cinemaId)?.name}
                  </span>
                  <h2>{r.name}</h2>
                  <p>
                    {r.rows * r.columns} ghế · {r.columns} ghế mỗi hàng
                  </p>
                  <p className="fine muted">Thường · VIP · Đôi</p>
                  <button
                    className="button outline small"
                    disabled={busy}
                    onClick={() =>
                      run(() => save("admin.room.toggle", { id: r.id }))
                    }
                  >
                    {r.active ? "Tạm đóng phòng" : "Mở phòng"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
      {modal && (
        <Modal
          label={modal.type === "movie" ? "Chỉnh sửa phim" : "Thêm suất chiếu"}
          onClose={() => setModal(null)}
        >
          {modal.type === "movie" ? (
            <MovieForm movie={modal.movie} save={save} />
          ) : (
            <ShowForm save={save} />
          )}
        </Modal>
      )}
    </>
  );
}
function BookingTable({ bookings }) {
  const { run, command, notify, busy } = useCinema();
  return bookings.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Mã đơn / phim</th>
            <th>Ghế</th>
            <th>Tổng mô phỏng</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>
                <strong>{b.snapshot.movie}</strong>
                <small>{b.id.slice(0, 18)}…</small>
              </td>
              <td>{b.seats.join(", ")}</td>
              <td>{money(b.total)}</td>
              <td>
                <span className={`status ${statusOf(b)}`}>{statusText(b)}</span>
              </td>
              <td>
                {statusOf(b) === "held" ? (
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await command("admin.cancel", { id: b.id });
                        notify("Đã hủy giữ chỗ demo.");
                      })
                    }
                  >
                    Hủy giữ chỗ
                  </button>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="muted">Chưa có đơn đặt vé.</p>
  );
}
function MovieForm({ movie: m, save }) {
  const { run, busy } = useCinema();
  return (
    <form
      id="movie-form"
      className="form-modal"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        run(() =>
          save("admin.movie", {
            id: m?.id,
            title: d.get("title"),
            genre: d.get("genre"),
            duration: Number(d.get("duration")),
            description: d.get("description"),
            poster: d.get("poster"),
            status: d.get("status"),
            active: d.has("active"),
          }),
        );
      }}
    >
      <span className="eyebrow">THƯ VIỆN MÔ PHỎNG</span>
      <h2>{m ? "Chỉnh sửa phim" : "Thêm phim mẫu"}</h2>
      <label>
        Tên phim
        <input
          name="title"
          required
          maxLength="100"
          defaultValue={m?.title || ""}
        />
      </label>
      <div className="form-row">
        <label>
          Thể loại
          <input
            name="genre"
            required
            maxLength="60"
            defaultValue={m?.genre || ""}
          />
        </label>
        <label>
          Thời lượng (phút)
          <input
            name="duration"
            type="number"
            min="1"
            max="220"
            required
            defaultValue={m?.duration || 100}
          />
        </label>
      </div>
      <label>
        Giới thiệu
        <textarea
          name="description"
          maxLength="600"
          rows="3"
          defaultValue={m?.description || ""}
        />
      </label>
      <label>
        URL poster (HTTPS)
        <input
          name="poster"
          type="url"
          defaultValue={m?.posterSource || m?.poster || ""}
        />
      </label>
      <label>
        Suất demo
        <select name="status" defaultValue={m?.status || "now"}>
          <option value="now">Đang mở suất</option>
          <option value="soon">Sắp mở suất</option>
        </select>
      </label>
      <label className="check-inline">
        <input
          type="checkbox"
          name="active"
          defaultChecked={m?.active !== false}
        />{" "}
        Hiển thị phim
      </label>
      <button className="button full" disabled={busy}>
        Lưu phim
      </button>
    </form>
  );
}
function ShowForm({ save }) {
  const { state, run, busy } = useCinema();
  return (
    <form
      id="show-form"
      className="form-modal"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        run(() =>
          save("admin.show", {
            movieId: d.get("movie"),
            roomId: d.get("room"),
            startsAt: new Date(d.get("start")).getTime(),
            price: Number(d.get("price")),
          }),
        );
      }}
    >
      <span className="eyebrow">LỊCH CHIẾU MÔ PHỎNG</span>
      <h2>Thêm suất chiếu</h2>
      <label>
        Phim
        <select name="movie">
          {state.movies
            .filter((m) => m.active)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
        </select>
      </label>
      <label>
        Phòng
        <select name="room">
          {state.rooms
            .filter((r) => r.active)
            .map((r) => (
              <option key={r.id} value={r.id}>
                {cinemas.find((c) => c.id === r.cinemaId)?.name} · {r.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Ngày giờ
        <input type="datetime-local" name="start" required />
      </label>
      <label>
        Giá ghế thường (đ)
        <input
          type="number"
          name="price"
          min="1000"
          max="1000000"
          step="1000"
          required
          defaultValue="90000"
        />
      </label>
      <p className="fine muted">
        Kiểm tra trùng lịch và 20 phút dọn phòng trước khi lưu.
      </p>
      <button className="button full" disabled={busy}>
        Lưu suất chiếu
      </button>
    </form>
  );
}
function ComboForm({ combo: c, save }) {
  const { run, busy } = useCinema();
  return (
    <form
      className="admin-panel"
      data-admin-combo={c.id}
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        run(() =>
          save("admin.combo", {
            id: c.id,
            price: Number(d.get("price")),
            active: d.has("active"),
          }),
        );
      }}
    >
      <SnackArt type={c.icon} />
      <h2>{c.name}</h2>
      <label>
        Giá mô phỏng (đ)
        <input
          name="price"
          type="number"
          min="1000"
          max="1000000"
          step="1000"
          required
          defaultValue={c.price}
        />
      </label>
      <label className="check-inline">
        <input
          type="checkbox"
          name="active"
          defaultChecked={c.active !== false}
        />{" "}
        Đang phục vụ
      </label>
      <button className="button small" disabled={busy}>
        Lưu combo
      </button>
    </form>
  );
}
