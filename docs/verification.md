# Ma trận kiểm chứng

Không xem một mục là PASS chỉ vì có script. Kết quả cụ thể của nhánh nằm trong PR/CI và báo cáo nghiệm thu.

| Nhóm             | Kiểm tra                                                                                                                                         | Công cụ                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| Nghiệp vụ        | Phụ thu VIP, ghế sai, ghế trùng, tối đa 8, hết hạn đúng mốc, owner, hủy, retry                                                                   | Node test                   |
| SQL thật         | Áp migration; anon bị chặn; RLS owner; chặn ghi trực tiếp và đọc private; admin allowlist; giá server; ghế sai phòng; trùng; hết hạn; hủy; retry | PGlite                      |
| Đồng thời server | Hai kết nối cùng tranh một ghế, một thành công, một seat_unavailable, một claim                                                                  | PostgreSQL 17 trong CI      |
| Giao diện        | Desktop/mobile, không tràn ngang trang chủ; offline sau tải; đặt vé; consent; QR; reload                                                         | Playwright Chromium         |
| Đồng thời demo   | Hai tab cùng tranh một ghế, một hold, một báo lỗi                                                                                                | IndexedDB + Playwright      |
| Quản trị demo    | Thêm phim, lưu, không thực thi HTML người dùng                                                                                                   | Playwright                  |
| Đóng gói         | URL base /hoa-hoa-cinema/, không CDN hoặc khóa runtime                                                                                           | Vite production build + E2E |
| Thư viện         | Cảnh báo mức high trở lên                                                                                                                        | npm audit trong CI          |

Đã chạy local: **8/8 Node/PGlite test**, **10/10 Playwright test** (desktop và mobile), build production thành công, audit không phát hiện lỗ hổng tại thời điểm chạy. Hủy và hết hạn được kiểm thử qua giao diện. Đã quan sát ảnh trang chủ ở 1440px và 390px; ảnh có thể tạo bằng `node tests/capture.mjs` sau khi mở preview (mặc định cổng 4173; cấu hình bằng DEMO_URL và SCREENSHOT_DIR).

Kiểm tra thủ công trước review: dùng bàn phím qua menu/ghế/checkout, quan sát focus; thử thêm lịch trùng; phân biệt vé và doanh thu mô phỏng. Chưa thực hiện audit WCAG toàn diện hoặc kiểm thử Safari/Firefox. Không có bảo đảm cross-device trong demo. Test hai session PostgreSQL chỉ được ghi nhận PASS khi có kết quả CI tương ứng trong PR.
