# Supabase: kế hoạch tích hợp và bảo mật

Không có kết nối Supabase trong demo hiện tại. Chỉ áp dụng vào **project riêng của Nhóm 7**. Không dùng dự án hoặc khóa của hệ thống khác.

## Khởi tạo sau review

1. Tạo Supabase project riêng; giữ mật khẩu/khóa ở trình quản lý bí mật.
2. Áp dụng `supabase/migrations/202611300001_booking.sql` qua migration runner hoặc SQL Editor dưới vai trò DBA. Không chạy file fixture test trên Supabase.
3. Chạy `supabase/seed.sql` một lần để có catalog tổng hợp. Không chạy lại vì các UUID cố định.
4. Bật Supabase Auth theo nhu cầu; thêm UUID quản trị vào `private.admins` bằng DBA. Không cung cấp API tự đăng ký admin.
5. Trong môi trường **demo riêng**, DBA có thể `update private.settings set demo_checkout=true where id;`. Mặc định checkout bị tắt. RPC này chỉ tạo trạng thái `simulated`, không được dùng để ghi nhận đã thu tiền thật.
6. Adapter frontend tương lai dùng URL project và publishable/anon key với JWT Auth. Không nhúng service_role hoặc database password vào browser, GitHub hay Pages.

## Hợp đồng RPC

| RPC                    | Quyền              | Đầu vào                                  | Trách nhiệm                                                                          |
| ---------------------- | ------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `hold_seats`           | authenticated      | showtime UUID, seat UUID[], request UUID | Xác minh user, số ghế, suất tương lai, room; tính giá; hold 5 phút; retry idempotent |
| `confirm_demo_booking` | authenticated      | booking UUID                             | Owner, hạn giữ, suất mở, cấu hình demo; ghi simulated                                |
| `cancel_hold`          | authenticated      | booking UUID                             | Owner, chỉ held; giải phóng claim                                                    |
| `occupied_seats`       | anon/authenticated | showtime UUID                            | Chỉ seat UUID đang held hoặc confirmed; không lộ booking/user                        |

Mutation booking chỉ qua RPC: thu hồi quyền insert/update/delete trực tiếp, bật RLS trên mọi bảng public. Khách authenticated đọc booking và snapshot của mình. Catalog đọc public; ghi cần allowlist admin trong schema private không được client truy cập. `security definer` cần quyền vượt RLS để bảo đảm giao dịch; mỗi hàm cố định `search_path=''`, dùng tên schema đầy đủ, thu hồi EXECUTE mặc định và cấp theo vai trò.

Khóa advisory theo owner + request giúp retry đồng thời không tạo hai booking; khóa hàng showtime thống nhất thứ tự cho hold/confirm/cancel; unique `(showtime_id,seat_id)` là hàng rào cuối. Giá và phụ thu lấy từ catalog database, không nhận tổng tiền client. Hết hạn được tính sau khi đã nhận khóa. Các bảng catalog cần chỉ cho admin tin cậy thay đổi; trước production phải kiểm tra xung đột lịch phòng và cấm thay đổi room/seat đang có booking.

## Kiểm chứng và hạn chế

Test dùng migration nguyên bản, schema Auth giả trong database test, roles anon/authenticated thực và JWT claim giả qua session setting. Đây là kiểm thử PostgreSQL, chưa phải kiểm thử tích hợp dịch vụ Supabase Auth/PostgREST thực. PGlite kiểm tra chức năng/RLS trong một kết nối; CI PostgreSQL 17 kiểm tra tranh chấp hai session. Cần thêm kiểm thử endpoint với JWT thật, cấu hình grant mặc định của project, rate limit chống chiếm ghế và quan sát lỗi trước triển khai.

Không có ticket kiểm soát cửa thật. QR demo là JSON với nhãn `HHC_DEMO_ONLY`, không chữ ký, không chứa dữ liệu cá nhân. Vé production cần token ngẫu nhiên không đoán được, quyền đọc và endpoint check-in phía server.

Nguồn tham chiếu: [Supabase Database Functions](https://supabase.com/docs/guides/database/functions), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [PostgreSQL Explicit Locking](https://www.postgresql.org/docs/17/explicit-locking.html).
