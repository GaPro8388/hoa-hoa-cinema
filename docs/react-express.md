# React.js + Node.js / Express.js — Nhóm 7

Chủ nhiệm **Phạm Phước Hòa**. Thành viên Phạm Tuấn Anh. Repository duy nhất `GaPro8388/hoa-hoa-cinema`; không dùng tài nguyên TTTM-app.

## Cấu trúc đúng yêu cầu môn học

```text
src/main.jsx               React createRoot + StrictMode
src/react/App.jsx          Router hash, layout và lifecycle React
src/react/context.jsx      State, phiên khách, thao tác bất đồng bộ
src/react/components.jsx   Component dùng lại, modal, thẻ phim, QR
src/react/pages.jsx        Trang chủ, tìm phim, chi tiết, lịch, nguồn
src/react/booking-pages.jsx Ghế, combo, checkout, QR và vé đã đặt
src/react/admin.jsx        Đăng nhập và Dashboard CRUD
src/services/cinema.js     fetch -> REST API; adapter offline tách rõ
server/index.js            Node entry, cấu hình và shutdown
server/app.js              Express REST API, cookie, quyền và middleware
server/store.js            File đơn tiến trình / PostgreSQL transaction
server/migrations/         Bảng private của Express, không mở qua anon
shared/commands.js         Validation và nghiệp vụ dùng chung
```

React render JSX và quản lý sự kiện/state; không dùng `innerHTML` để dựng ứng dụng. Hai SVG minh họa tĩnh do repository viết sẵn vẫn dùng chuỗi SVG, không chứa dữ liệu từ người dùng. Mã renderer vanilla v2 đã bỏ khỏi entry/runtime.

## Chạy full stack ở máy

Node 22.12+; khuyến nghị Node 24 theo CI. `npm ci`, sao chép `.env.example` thành `.env`, đặt `ADMIN_PASSWORD` riêng ít nhất 12 ký tự và `SESSION_SECRET` ít nhất 32 ký tự ngẫu nhiên. Không đưa giá trị vào GitHub hoặc chat.

- `npm run dev`: Express cổng 3001 + Vite React cổng 5173; Vite proxy `/api` sang Express.
- `npm run build` rồi `npm start`: Express phục vụ cả React và API tại `http://localhost:3001/hoa-hoa-cinema/`.
- Nếu không đặt mật khẩu quản trị, API quản trị bị khóa; khách vẫn xem phim và đặt vé.
- Nếu không cấu hình database, dữ liệu lưu trong `server/data/cinema.json`. Chỉ chạy **một tiến trình** trong chế độ file. `SESSION_SECRET` cố định để phiên khách tiếp tục hoạt động sau restart.
- `DATABASE_URL` dùng PostgreSQL riêng Nhóm 7 (có thể là Supabase PostgreSQL); `DATABASE_SSL=true` bật xác thực chứng chỉ TLS. Không dùng anon/publishable key để kết nối backend SQL. Không tắt xác thực chứng chỉ để chữa lỗi kết nối.

## API và luồng

| Method | Route                                        | Quyền / tác dụng                                                             |
| ------ | -------------------------------------------- | ---------------------------------------------------------------------------- |
| GET    | `/api/health`                                | Công khai; công nghệ, chế độ lưu trữ                                         |
| POST   | `/api/session`                               | Cookie HttpOnly cho phiên khách                                              |
| GET    | `/api/state`                                 | Danh mục, ghế chiếm; chỉ đơn của khách, hoặc mọi đơn khi admin               |
| GET    | `/api/movies`, `/api/shows`, `/api/bookings` | Danh mục/suất và đơn của phiên                                               |
| POST   | `/api/bookings/hold`                         | Giữ tối đa 8 ghế trong 5 phút, khóa tranh chấp                               |
| PUT    | `/api/bookings/:id/combos`                   | Máy chủ lấy giá từ danh mục                                                  |
| POST   | `/api/bookings/:id/checkout`                 | Giả lập thành công/từ chối, retry idempotent                                 |
| POST   | `/api/bookings/:id/cancel`                   | Chỉ chủ đơn được hủy giữ chỗ                                                 |
| POST   | `/api/admin/login`, `/logout`                | Mật khẩu server, cookie admin tối đa 2 giờ                                   |
| POST   | `/api/admin/commands/:action`                | `movie`, `show`, `show.toggle`, `combo`, `room.toggle`, `cancel`; admin only |

Client không gửi giá có thẩm quyền, owner hoặc quyền admin. Express lấy owner từ cookie HMAC, kiểm tra hạn giữ chỗ bằng đồng hồ server và tính tổng từ danh mục. API chỉ công khai showId/ghế bị chiếm của khách khác, không lộ đơn. Cookie ký có expiry, login rate-limit, JSON limit và Origin allowlist; production cookie Secure. Đây là guest session, chưa có tài khoản khách/khôi phục vé bằng email. Không có cổng tiền thật hoặc Auth Supabase.

File: mọi mutation đi qua hàng đợi, clone để rollback và rename file sau ghi. PostgreSQL: row lock `FOR UPDATE`, mutation+save trong transaction, rollback khi lỗi; schema `hhc_private` không cấp quyền anon/authenticated. Đây là lưu trữ JSON cho đồ án ít tải, serialize toàn bộ trạng thái; chưa phải thiết kế tối ưu cho chuỗi rạp nhiều traffic. Migration normalized trong `supabase/` của v1 được giữ để tham khảo nhưng **không phải** persistence mà UI v3 gọi.

## Chạy frontend offline

`npm run build:offline` rồi `npm run preview`. Banner ghi rõ **chưa kết nối Express**; dùng IndexedDB riêng và admin thực hành local. Không tự fallback offline khi API lỗi. Trang không được tuyên bố là full stack khi đang ở mode này. Đơn offline cũ không tự nhập lên máy chủ, phim đã lưu chỉ trên thiết bị.

## Triển khai miễn phí

GitHub Pages chỉ host tệp frontend, không chạy Express: [tài liệu Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Vì vậy bản Pages dùng build offline có nhãn; không xem đây là backend đã online.

Để trình diễn đúng React + Express online, dùng `render.yaml` trên Render Free, cùng origin cho UI/API. [Giới hạn Free chính thức](https://render.com/docs/free): dịch vụ có thể ngủ, filesystem không bền qua restart/redeploy; không lưu đơn lâu dài bằng file trên Render Free. Cần một PostgreSQL miễn phí **riêng Nhóm 7**, cấu hình `DATABASE_URL` trước khi nghiệm thu persistence online. Không tạo dịch vụ trả phí/VPS.

Sau khi PR được review: tạo Web Service từ repo/nhánh đã duyệt, `npm ci && npm run build`, `npm start`, plan Free, đặt `SESSION_SECRET`, `ADMIN_PASSWORD`, `DATABASE_URL`, `FRONTEND_ORIGINS` bằng origin HTTPS thực tế. Node tự dùng `PORT` Render cung cấp. Không để secret trong `VITE_*`. Mở `/api/health`, thử đặt vé từ hai trình duyệt khác nhau, kiểm tra restart không mất đơn và kiểm tra truy cập admin bị chặn trước khi đăng nhập.

Tài khoản hosting/database và giá trị cấu hình chưa được cung cấp; blueprint là cấu hình chuẩn bị, không phải bằng chứng đã deploy. Khi dùng hai host riêng cho Pages và API cần cookie cross-site và cấu hình Origin/HTTPS phù hợp; ưu tiên cùng origin để tránh trình duyệt chặn cookie bên thứ ba.

## Kiểm thử

`npm test` chạy unit + Supertest Express thực; `npm run build && npm run test:fullstack` chạy UI React với Express thật (desktop + iPhone Chromium); `npm run build:offline && npm run test:e2e` kiểm tra hồi quy 4 profile; preview offline rồi `npm run test:a11y` và `npm run capture`.

`npm run test:postgres` chỉ chạy với `TEST_DATABASE_URL` disposable rỗng, không trỏ vào database của người dùng. CI kiểm tra cả migration v1 và adapter PostgreSQL Express v3, hai kết nối tranh một ghế và rollback/ACL. Ảnh profile Chromium không chứng nhận Safari/thiết bị vật lý. Kết quả thực tế và SHA ghi trong PR/báo cáo nghiệm thu, không xem có script là đã PASS.
