# Báo cáo nền tảng — Nhóm 7

> Tài liệu lịch sử của nền tảng v1/Supabase. Bản hiện tại dùng **React.js + Node.js/Express.js**: xem [kiến trúc và triển khai v3](react-express.md). Không dùng mô tả backend dự kiến dưới đây để báo cáo trạng thái đã tích hợp của v3.

**Đề tài:** Movie Ticket Booking System — Hoà Hoà Cinema. **Chủ nhiệm:** Phạm Phước Hòa. **Thành viên:** Phạm Tuấn Anh.

## Bài toán và phạm vi

Khách xem danh mục, chọn suất và ghế, giữ chỗ có thời hạn, xác nhận mô phỏng và nhận vé QR. Quản trị dữ liệu phim/phòng/suất phục vụ bài thực hành. Demo không thu tiền và không lưu dữ liệu cá nhân. Bản tích hợp Supabase cần tài khoản người dùng thật và phân quyền phía database; UI demo không đại diện cho kiểm soát truy cập thật.

Yêu cầu: giao diện tiếng Việt responsive; tổng tiền theo ghế; tối đa 8 ghế; giữ chỗ 5 phút; không có hai chủ sở hữu đồng thời trên cùng ghế/suất; người dùng chỉ đọc đặt chỗ của mình; không cho client tự đặt giá hoặc trạng thái. Thời gian server quyết định trong backend dự kiến. Thời gian trình duyệt chỉ phục vụ demo.

## Kiến trúc

```mermaid
flowchart LR
  U[Người dùng] --> UI[Frontend tiếng Việt / GitHub Pages]
  UI --> D[Demo IndexedDB / cùng origin]
  UI -. tích hợp tương lai .-> A[Supabase Auth]
  UI -. JWT + RPC tương lai .-> P[PostgreSQL + RLS]
  P --> L[Khóa giao dịch + unique seat claims]
```

Frontend tách dữ liệu mẫu, nghiệp vụ thuần, giao dịch lưu trữ và UI. QR được tạo tại máy bằng thư viện đóng gói, không gửi mã vé đến dịch vụ ngoài. CSS tạo hình poster gốc, không phụ thuộc ảnh/phông từ CDN.

## Use case

| Tác nhân                | Use case                      | Kết quả / ngoại lệ                                      |
| ----------------------- | ----------------------------- | ------------------------------------------------------- |
| Khách demo              | Tìm phim, chọn suất, chọn ghế | Rỗng, ghế đã giữ, tối đa 8                              |
| Khách demo              | Giữ chỗ                       | Thành công hoặc xung đột; toàn bộ giao dịch rollback    |
| Khách demo              | Xác nhận mô phỏng             | Vé QR; từ chối khi hết hạn hoặc đóng suất               |
| Khách demo              | Hủy / xem vé                  | Hủy hold, đọc vé của phiên tab                          |
| Người thực hành         | Thêm phim/phòng/lịch          | Lưu local, kiểm tra trùng phòng khi thêm lịch           |
| Admin backend tương lai | Quản lý catalog               | Allowlist do DBA cấp, không lấy role từ metadata client |

## ERD cho backend dự kiến

```mermaid
erDiagram
  AUTH_USERS ||--o{ BOOKINGS : owns
  MOVIES ||--o{ SHOWTIMES : schedules
  ROOMS ||--o{ SHOWTIMES : hosts
  ROOMS ||--|{ SEATS : contains
  SHOWTIMES ||--o{ BOOKINGS : receives
  BOOKINGS ||--|{ BOOKING_SEATS : snapshots
  SEATS ||--o{ BOOKING_SEATS : priced
  BOOKINGS ||--o{ SEAT_CLAIMS : occupies
  SHOWTIMES ||--o{ SEAT_CLAIMS : locks
  SEATS ||--o{ SEAT_CLAIMS : unique_per_show
```

`booking_seats` giữ lịch sử giá; `seat_claims` chỉ giữ quyền chiếm ghế hiện tại, khóa chính `(showtime_id,seat_id)`. Xóa claim sau hủy/hết hạn không xóa lịch sử. RLS chặn đọc đặt chỗ của người khác; RPC occupancy chỉ trả seat_id, không trả chủ sở hữu.

## Sequence đặt vé backend dự kiến

```mermaid
sequenceDiagram
  actor Khach
  participant UI
  participant RPC
  participant DB
  Khach->>UI: Chọn suất và ghế
  UI->>RPC: hold_seats(show, seats, request UUID) + JWT
  RPC->>DB: Khóa request key và hàng showtime
  RPC->>DB: Dọn hold hết hạn, kiểm tra room/ghế, tính giá
  RPC->>DB: Tạo booking, snapshot giá, claim (atomic)
  DB-->>UI: booking_id hoặc lỗi (rollback)
  Khach->>UI: Đồng ý mô phỏng
  UI->>RPC: confirm_demo_booking(id)
  RPC->>DB: Khóa show, kiểm tra owner + expiry + cấu hình demo
  DB-->>UI: Xác nhận simulated, giữ claim
  UI-->>Khach: QR demo
```

State machine: `held → confirmed | cancelled | expired`. Không hủy vé confirmed bằng RPC hold. Retry cùng request trả booking cũ; payload khác bị từ chối. Hold hết hạn được dọn khi có hold mới; occupancy lọc hết hạn ngay cả trước khi dọn. Không có cron bắt buộc.

## Kịch bản bảo vệ 7–10 phút

1. Giới thiệu Nhóm 7, phạm vi học thuật và chỉ rõ banner mô phỏng.
2. Trình bày trang chủ desktop/mobile, tìm kiếm, lọc và lịch chiếu.
3. Chọn A1 + D1, giải thích phụ thu VIP và thời hạn 5 phút.
4. Mở hai tab cùng chọn một ghế: chỉ một tab được giữ. Giải thích giới hạn cùng origin và bảo đảm backend bằng PostgreSQL trong CI.
5. Xác nhận mô phỏng, xem QR; nhắc vé không dùng vào rạp. Reload và xem lại vé.
6. Trình bày quản trị local, thêm phim và lịch; thử lịch trùng để thấy kiểm tra.
7. Mở ERD, giải thích unique claim, RLS, khóa hàng và giá server; cho xem test migration và CI thực tế.
8. Nêu phần tiếp theo: Auth, adapter Supabase, admin UI được bảo vệ, rate limit, kiểm tra lịch phòng phía DB, giám sát; không gọi thanh toán thật đã hoàn thành.

## Giới hạn và hướng phát triển

Chưa có đăng nhập, email, hoàn tiền, scan kiểm soát vào rạp, provider thanh toán thật, phân quyền admin UI, adapter Supabase hoặc kiểm tra xếp lịch phòng phía database. Catalog backend chỉ quản lý bởi admin tin cậy; cần bổ sung ràng buộc lịch trùng trước vận hành. Không có thông tin sinh viên/lớp/giảng viên được bịa thêm. Ngân sách mục tiêu 0 đồng phụ thuộc hạn mức miễn phí của nhà cung cấp; không khởi tạo dịch vụ trả phí.
