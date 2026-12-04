import { useRef, useState } from "react";
import QRCode from "qrcode";
import { seatsFor, ticketPrice, activeBookings } from "../booking.js";
import { cinemas } from "../cinema-data.js";
import { useCinema } from "./context.jsx";
import {
  Empty,
  Icon,
  imageUrl,
  Steps,
  Summary,
  ComboCard,
  QR,
  date,
  dateShort,
  time,
  money,
  statusOf,
  statusText,
  useNow,
} from "./components.jsx";
export function Seats({ id }) {
  const { state, run, command, notify, busy } = useCinema(),
    [selected, setSelected] = useState([]),
    requestId = useRef(crypto.randomUUID());
  const show = state.shows.find((s) => s.id === decodeURIComponent(id)),
    m = state.movies.find((m) => m.id === show?.movieId),
    room = state.rooms.find((r) => r.id === show?.roomId);
  const occupied = (state.occupied || activeBookings(state))
      .filter((b) => b.showId === show?.id)
      .flatMap((b) => b.seats),
    seats = selected.filter((id) => !occupied.includes(id));
  if (
    !show ||
    !m?.active ||
    !room?.active ||
    !show.active ||
    show.startsAt <= Date.now()
  )
    return <Unavailable />;
  const c = cinemas.find((c) => c.id === room.cinemaId);
  function select(id) {
    if (seats.includes(id)) setSelected(seats.filter((x) => x !== id));
    else if (seats.length < 8) setSelected([...seats, id]);
    else notify("Bạn chỉ được chọn tối đa 8 ghế.");
  }
  function keyboard(e) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key))
      return;
    e.preventDefault();
    const buttons = [...e.currentTarget.querySelectorAll("[data-seat]")],
      delta = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -room.columns,
        ArrowDown: room.columns,
      }[e.key];
    let next = buttons.indexOf(e.target) + delta;
    while (next >= 0 && next < buttons.length && buttons[next].disabled)
      next += delta;
    buttons[next]?.focus();
  }
  return (
    <section className="section-width booking-section">
      <Steps current={0} />
      <div className="booking-heading">
        <div>
          <a className="breadcrumb" href={`#schedule?movie=${m.id}`}>
            Lịch chiếu / Chọn ghế
          </a>
          <h1>{m.title}</h1>
          <p>
            {c.name} · {room.name} · {time(show.startsAt)} ·{" "}
            {date(show.startsAt)}
          </p>
        </div>
        <span className="format-badge">{show.format}</span>
      </div>
      <div className="booking-layout">
        <section className="seat-panel">
          <div className="screen-line">
            <span>MÀN HÌNH</span>
          </div>
          <div className="seat-scroll">
            <div
              className="seat-map"
              role="group"
              aria-label={`Sơ đồ ghế ${room.name}`}
              onKeyDown={keyboard}
            >
              {Array.from({ length: room.rows }, (_, row) => {
                const letter = String.fromCharCode(65 + row);
                return (
                  <div className="seat-row" key={letter}>
                    <span className="row-label">{letter}</span>
                    {seatsFor(room)
                      .filter((s) => s.row === letter)
                      .map((s) => (
                        <button
                          key={s.id}
                          className={`seat ${s.type} ${seats.includes(s.id) ? "selected" : ""} ${s.number === 5 ? "aisle" : ""}`}
                          data-seat={s.id}
                          aria-label={`Ghế ${s.id}${s.type === "vip" ? " VIP" : s.type === "couple" ? " đôi" : ""}${occupied.includes(s.id) ? ", đã giữ hoặc đặt" : ""}`}
                          aria-pressed={seats.includes(s.id)}
                          disabled={occupied.includes(s.id)}
                          onClick={() => select(s.id)}
                        >
                          {s.id}
                        </button>
                      ))}
                    <span className="row-label">{letter}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="seat-legend">
            <span>
              <i />
              Thường
            </span>
            <span>
              <i className="vip" />
              VIP +25.000đ
            </span>
            <span>
              <i className="couple" />
              Đôi +35.000đ/ghế
            </span>
            <span>
              <i className="chosen" />
              Đang chọn
            </span>
            <span>
              <i className="occupied" />
              Đã giữ / đặt
            </span>
          </div>
          <p className="seat-help">
            Chọn tối đa 8 ghế. Dùng phím mũi tên để di chuyển trên sơ đồ. Giữ
            chỗ 5 phút từ khi tiếp tục.
          </p>
        </section>
        <aside className="order-summary">
          <div className="summary-film">
            <img src={imageUrl(m.poster)} alt="" width="72" height="105" />
            <div>
              <span className="eyebrow">BUỔI PHIM CỦA BẠN</span>
              <h2>{m.title}</h2>
              <p>
                {show.format} · {m.duration} phút
              </p>
            </div>
          </div>
          <div className="summary-details">
            <p>
              <span>Rạp</span>
              <strong>{c.name}</strong>
            </p>
            <p>
              <span>Suất chiếu</span>
              <strong>
                {time(show.startsAt)} · {dateShort(show.startsAt)}
              </strong>
            </p>
            <p>
              <span>Ghế đã chọn</span>
              <strong>{seats.join(", ") || "Chưa chọn ghế"}</strong>
            </p>
          </div>
          <p className="order-total">
            <span>Tổng vé ({seats.length})</span>
            <strong>{money(ticketPrice(show, room, seats))}</strong>
          </p>
          <button
            className="button full"
            id="hold"
            disabled={!seats.length || busy}
            onClick={() =>
              run(async () => {
                const b = await command("hold", {
                  showId: show.id,
                  seats,
                  requestId: requestId.current,
                });
                location.hash = `combos/${b.id}`;
              })
            }
          >
            Tiếp tục · Bắp & nước <Icon name="bag" size={18} />
          </button>
          <p className="summary-fine">Chưa thanh toán · Giá mô phỏng</p>
        </aside>
      </div>
    </section>
  );
}
export function Unavailable() {
  return (
    <section className="section-width booking-section">
      <h1>Suất chiếu chưa sẵn sàng</h1>
      <Empty
        title="Chưa thể tiếp tục"
        description="Suất đã bắt đầu, đóng bán hoặc đặt chỗ không thuộc phiên này."
        action="Tìm suất khác"
        href="#schedule"
      />
    </section>
  );
}
function BookingState({ booking: b }) {
  if (b.status === "confirmed") return <Ticket booking={b} />;
  return (
    <section className="section-width booking-section">
      <h1>
        {statusOf(b) === "expired"
          ? "Giữ chỗ đã hết hạn"
          : statusOf(b) === "cancelled"
            ? "Bạn đã hủy giữ chỗ"
            : "Không thể tiếp tục"}
      </h1>
      <Empty
        title="Một buổi phim khác đang chờ bạn"
        action="Chọn lại suất chiếu"
        href="#schedule"
      />
    </section>
  );
}
export function BookingRoute({ id, route }) {
  const { state, session } = useCinema(),
    b = state.bookings.find((b) => b.id === id && b.owner === session.owner);
  if (!b) return <Unavailable />;
  if (route === "ticket")
    return b.status === "confirmed" ? (
      <Ticket booking={b} />
    ) : (
      <BookingState booking={b} />
    );
  if (statusOf(b) !== "held") return <BookingState booking={b} />;
  return route === "combos" ? <Combos booking={b} /> : <Checkout booking={b} />;
}
function Cancel({ id }) {
  const { run, command, busy } = useCinema();
  return (
    <button
      className="text-link"
      disabled={busy}
      onClick={() =>
        run(async () => {
          await command("cancel", { id });
          location.hash = "tickets";
        })
      }
    >
      Hủy giữ chỗ
    </button>
  );
}
function Combos({ booking: b }) {
  const { state, run, command, busy } = useCinema(),
    [draft, setDraft] = useState(() =>
      Object.fromEntries(b.items.map((x) => [x.id, x.quantity])),
    ),
    now = useNow();
  const items = state.combos
      .filter((c) => c.active !== false && draft[c.id])
      .map((c) => ({ ...c, quantity: draft[c.id] })),
    total = items.reduce((n, c) => n + c.price * c.quantity, 0),
    preview = { ...b, items, comboTotal: total, total: b.ticketTotal + total };
  return (
    <section className="section-width booking-section">
      <Steps current={1} />
      <div className="booking-heading">
        <div>
          <span className="eyebrow">THÊM MỘT CHÚT NGỌT NGÀO</span>
          <h1>Buổi phim ngon hơn.</h1>
          <p>Chọn combo yêu thích hoặc tiếp tục mà không thêm bắp nước.</p>
        </div>
        <Cancel id={b.id} />
      </div>
      <div className="booking-layout">
        <div>
          <div className="combo-grid">
            {state.combos
              .filter((c) => c.active !== false)
              .map((c) => (
                <ComboCard
                  key={c.id}
                  combo={c}
                  quantity={draft[c.id] || 0}
                  onChange={(q) => setDraft({ ...draft, [c.id]: q })}
                />
              ))}
          </div>
          <p className="muted fine">
            Sản phẩm và giá mô phỏng cho đồ án. Không có nhận hàng thật tại rạp.
          </p>
        </div>
        <Summary booking={preview}>
          <button
            className="button full"
            data-save-combos={b.id}
            disabled={busy || b.expiresAt <= now}
            onClick={() =>
              run(async () => {
                await command("combos", {
                  id: b.id,
                  items: items.map((c) => ({ id: c.id, quantity: c.quantity })),
                });
                location.hash = `checkout/${b.id}`;
              })
            }
          >
            Tiếp tục · Thanh toán <Icon name="shield" size={18} />
          </button>
        </Summary>
      </div>
    </section>
  );
}
function Checkout({ booking: b }) {
  const { run, command, notify, busy, offline } = useCinema(),
    [method, setMethod] = useState("vnpay"),
    [outcome, setOutcome] = useState("success"),
    [consent, setConsent] = useState(false),
    now = useNow();
  return (
    <section className="section-width booking-section">
      <Steps current={2} />
      <div className="booking-heading">
        <div>
          <a className="breadcrumb" href={`#combos/${b.id}`}>
            Bắp & nước / Thanh toán
          </a>
          <h1>Xác nhận cuộc hẹn.</h1>
          <p>Kiểm tra lần cuối trước khi tạo vé mô phỏng.</p>
        </div>
        <Cancel id={b.id} />
      </div>
      <div className="booking-layout">
        <section className="payment-panel">
          <div className="simulation-banner">
            <Icon name="shield" size={27} />
            <div>
              <strong>Đây là thanh toán giả lập</strong>
              <p>
                Không chuyển khoản, không nhập số thẻ. Không có khoản tiền nào
                được thu. Vé không có giá trị vào rạp.
              </p>
            </div>
          </div>
          <h2>Phương thức mô phỏng</h2>
          <fieldset className="payment-methods">
            <legend className="sr-only">
              Chọn phương thức thanh toán mô phỏng
            </legend>
            {[
              ["vnpay", "VNPAY", "Cổng thanh toán mô phỏng"],
              ["momo", "MoMo", "Ví điện tử mô phỏng"],
              ["card", "Thẻ ngân hàng", "Không yêu cầu thông tin thẻ"],
            ].map(([id, name, desc]) => (
              <label className="payment-option" key={id}>
                <input
                  type="radio"
                  name="method"
                  value={id}
                  checked={method === id}
                  onChange={() => setMethod(id)}
                />
                <span className={`method-logo ${id}`}>
                  {id === "card" ? "CARD" : name}
                </span>
                <span>
                  <strong>{name}</strong>
                  <small>{desc}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="scenario-label">
            Kịch bản trải nghiệm
            <select
              id="payment-outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            >
              <option value="success">Giao dịch thành công</option>
              <option value="failure">
                Giao dịch bị từ chối (thử lại được)
              </option>
            </select>
          </label>
          <label className="consent">
            <input
              type="checkbox"
              id="consent"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Tôi đã kiểm tra phim, suất chiếu, ghế và combo; tôi hiểu đây là
              thanh toán mô phỏng.
            </span>
          </label>
          <div className="payment-security">
            <Icon name="shield" size={18} />
            <span>
              {offline
                ? "Dữ liệu demo lưu trên thiết bị này."
                : "Express xác nhận giá và trạng thái giữ chỗ ở máy chủ."}{" "}
              Không gửi thông tin thanh toán tới bên thứ ba.
            </span>
          </div>
        </section>
        <Summary booking={b}>
          <button
            className="button full"
            id="checkout"
            disabled={!consent || busy || b.expiresAt <= now}
            onClick={() =>
              run(async () => {
                const result = await command("checkout", {
                  id: b.id,
                  method,
                  outcome,
                });
                if (result.paymentFailed) {
                  setConsent(false);
                  notify(
                    "Giao dịch mô phỏng bị từ chối. Ghế vẫn được giữ đến hết thời hạn; bạn có thể thử lại.",
                  );
                } else location.hash = `ticket/${b.id}`;
              })
            }
          >
            Xác nhận thanh toán mô phỏng
          </button>
        </Summary>
      </div>
    </section>
  );
}
export function Ticket({ booking: b }) {
  const { notify } = useCinema(),
    c = cinemas.find((c) => c.id === b.snapshot.cinemaId);
  async function download() {
    try {
      const url = await QRCode.toDataURL(
          JSON.stringify({ type: "HHC_DEMO_ONLY", id: b.id }),
          { width: 600, margin: 3 },
        ),
        a = document.createElement("a");
      a.href = url;
      a.download = `${b.id}-DEMO.png`;
      a.click();
    } catch {
      notify("Chưa thể tải mã QR.");
    }
  }
  return (
    <section className="section-width ticket-result">
      <Steps current={3} />
      <div className="success-heading">
        <span className="success-icon">
          <Icon name="check" size={30} />
        </span>
        <span className="eyebrow">ĐÃ XÁC NHẬN · THANH TOÁN MÔ PHỎNG</span>
        <h1>
          Hẹn bạn tại <em>màn ảnh lớn.</em>
        </h1>
        <p>Vé demo đã sẵn sàng. Không có khoản tiền nào được thu.</p>
      </div>
      <article className="full-ticket">
        <div className="ticket-main">
          <img
            src={imageUrl(b.snapshot.poster)}
            alt={`Poster ${b.snapshot.movie}`}
          />
          <div>
            <span className="eyebrow">HOÀ HOÀ CINEMA</span>
            <h2>{b.snapshot.movie}</h2>
            <p>
              {c?.name} · {b.snapshot.room}
            </p>
            <div className="ticket-data">
              <div>
                <small>NGÀY CHIẾU</small>
                <strong>{dateShort(b.snapshot.startsAt)}</strong>
              </div>
              <div>
                <small>GIỜ CHIẾU</small>
                <strong>{time(b.snapshot.startsAt)}</strong>
              </div>
              <div>
                <small>GHẾ CỦA BẠN</small>
                <strong>{b.seats.join(", ")}</strong>
              </div>
            </div>
            <p>
              {b.snapshot.format} · {b.snapshot.language}
            </p>
            {!!b.items.length && (
              <p className="ticket-combos">
                {b.items.map((x) => `${x.name} × ${x.quantity}`).join(" · ")}
              </p>
            )}
            <p>
              Tổng mô phỏng <strong>{money(b.total)}</strong>
            </p>
          </div>
        </div>
        <div className="ticket-stub">
          <QR id={b.id} />
          <strong>VÉ DEMO</strong>
          <small>KHÔNG CÓ GIÁ TRỊ VÀO RẠP</small>
          <code>{b.id}</code>
        </div>
      </article>
      <div className="ticket-actions">
        <button className="button" onClick={download}>
          <Icon name="download" /> Tải mã QR
        </button>
        <button className="button outline" onClick={() => window.print()}>
          In vé demo
        </button>
        <a className="text-link" href="#tickets">
          Vé của tôi
        </a>
      </div>
    </section>
  );
}
export function Tickets() {
  const { state, session, offline } = useCinema(),
    list = state.bookings
      .filter((b) => b.owner === session.owner)
      .slice()
      .reverse();
  return (
    <>
      <section className="page-intro section-width">
        <span className="eyebrow">NHỮNG CUỘC HẸN ĐƯỢC LƯU GIỮ</span>
        <h1>
          Vé của <em>bạn.</em>
        </h1>
        <p>
          {offline
            ? "Vé trên thiết bị này."
            : "Vé gắn với phiên khách trên trình duyệt này, được lưu tại máy chủ."}{" "}
          Tất cả đều là vé mô phỏng.
        </p>
      </section>
      <section className="section-width tickets-section">
        <div className="ticket-list">
          {list.map((b) => (
            <article className="ticket-card" key={b.id}>
              <img
                className="ticket-poster"
                src={imageUrl(b.snapshot.poster)}
                alt={`Poster ${b.snapshot.movie}`}
                loading="lazy"
              />
              <div className="ticket-copy">
                <span className={`status ${statusOf(b)}`}>{statusText(b)}</span>
                <h2>{b.snapshot.movie}</h2>
                <p>
                  {cinemas.find((c) => c.id === b.snapshot.cinemaId)?.name} ·{" "}
                  {b.snapshot.room}
                </p>
                <p>
                  {time(b.snapshot.startsAt)} · {date(b.snapshot.startsAt)}
                </p>
                <p>
                  Ghế <strong>{b.seats.join(", ")}</strong> · {money(b.total)}
                </p>
                <a
                  className="button outline small"
                  href={`#${b.status === "confirmed" ? "ticket" : "checkout"}/${b.id}`}
                >
                  {b.status === "confirmed"
                    ? "Xem vé & mã QR"
                    : statusOf(b) === "held"
                      ? "Tiếp tục đặt vé"
                      : "Xem chi tiết"}
                </a>
              </div>
              {b.status === "confirmed" && (
                <div className="mini-qr">
                  <QR id={b.id} size={116} />
                  <small>VÉ MÔ PHỎNG</small>
                </div>
              )}
            </article>
          ))}
          {!list.length && (
            <Empty
              title="Một buổi phim đang chờ bạn"
              description="Bắt đầu bằng một câu chuyện khiến bạn tò mò."
              action="Khám phá phim"
            />
          )}
        </div>
      </section>
    </>
  );
}
