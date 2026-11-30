# HOÀ HOÀ CINEMA

Đồ án hệ thống đặt vé xem phim tiếng Việt — **Nhóm 7**. Chủ nhiệm: **Phạm Phước Hòa**. Thành viên: Phạm Tuấn Anh. Mã nguồn MIT, public; phim, hình minh họa và dữ liệu đều được tạo riêng cho đồ án.

## Chạy demo

Yêu cầu Node.js 22+ (CI dùng Node 24). Lần đầu cần mạng để tải thư viện:

```sh
npm ci
npm run dev
```

Mở địa chỉ được in ra, có đường dẫn `/hoa-hoa-cinema/`. Có thể chạy bản đóng gói bằng `npm run build` rồi `npm run preview`. Sau khi cài thư viện, demo chạy qua máy chủ local không cần Internet, không cần tài khoản, Supabase, API key hay CDN. Không mở trực tiếp `index.html` bằng `file://`. GitHub Pages cần mạng để tải trang; chưa cung cấp service worker cho tải lại khi mất mạng.

## Có gì trong bản này?

- Trang chủ, tìm kiếm và lọc phim; lịch chiếu 5 ngày tiếp theo từ lần khởi tạo dữ liệu.
- Hai phòng mẫu, sơ đồ 48 ghế, giá thường/VIP, giới hạn 8 ghế, giữ chỗ 5 phút.
- Giao dịch IndexedDB chống giữ trùng ghế giữa các tab **cùng trình duyệt và cùng origin**. Không đồng bộ nhiều thiết bị.
- Xác nhận **thanh toán mô phỏng**, vé QR chứa mã demo; không nhập thẻ hay chuyển tiền. Vé không có giá trị vào rạp.
- Vé của phiên tab được lưu qua reload bằng sessionStorage + IndexedDB. Đóng phiên/xóa lưu trữ sẽ không còn danh tính demo. Đây không phải đăng nhập thật.
- Quản trị công khai cho demo: thêm phim, phòng, suất chiếu, mở/đóng bán và thống kê mô phỏng. Dữ liệu chỉ ở trình duyệt; không có phân quyền thực trong giao diện demo.
- Migration PostgreSQL cho hướng tích hợp Supabase riêng: RLS, giá phía server, giữ chỗ nguyên tử, quyền sở hữu, chống trùng, thời hạn, hủy và xác nhận demo bị tắt mặc định.

**Chưa kết nối Supabase hoặc nhà cung cấp thanh toán.** Không tuyên bố đây là hệ thống production. Dữ liệu demo không tự làm mới sau 5 ngày: xóa dữ liệu trang trong trình duyệt để khởi tạo lại.

## Kiểm thử

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm test` chạy nghiệp vụ JS và migration thật trong PostgreSQL WASM (PGlite), bao gồm RLS dưới vai trò anon/authenticated. Playwright dùng bản build, chạy desktop/mobile, thanh toán mô phỏng, QR, tải lại, ngoại tuyến sau tải tài nguyên, tranh chấp hai tab và chèn HTML.

CI còn chạy `npm run test:postgres` trên PostgreSQL 17 với hai kết nối đồng thời. Để chạy riêng, đặt `TEST_DATABASE_URL` trỏ đến **database test rỗng, dùng một lần**. Script tạo schema và roles, không được chạy trên dữ liệu thật.

## Review và triển khai

Phát triển từ `v3/project-foundation`, thay đổi trên `hhc/group7-offline-booking`, PR hướng vào `main`; liên kết issue #1. **Không tự merge.** Workflow Pages chỉ chạy sau khi kiểm thử trên push vào `main` thành công. Sau review/merge, chủ repo chọn Settings → Pages → Source: GitHub Actions. Địa chỉ dự kiến: `https://gapro8388.github.io/hoa-hoa-cinema/`; chỉ coi là đã xuất bản khi workflow deploy thành công. PR không tự xuất bản.

Xem [kiến trúc, ERD, use case và kịch bản bảo vệ](docs/academic.md), [hướng dẫn Supabase và bảo mật](docs/supabase.md), [ma trận kiểm thử](docs/verification.md).

## Độc lập tài nguyên

Chỉ dùng kho `GaPro8388/hoa-hoa-cinema`, dữ liệu tổng hợp, trình duyệt local và GitHub-hosted runner riêng cho repo. Không dùng mã nguồn, tài khoản dịch vụ, khóa, database, VPS, runner hoặc agent của TTTM-app. Không lưu bí mật hoặc thông tin khách hàng thật trong repo public. Stack Vanilla JS + Vite được chọn cho demo; nhóm cần xác nhận yêu cầu công nghệ của giảng viên trước khi mở rộng.
