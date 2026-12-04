# HOÀ HOÀ CINEMA · React + Express v3

Đồ án **Nhóm 7** · Chủ nhiệm **Phạm Phước Hòa** · Thành viên Phạm Tuấn Anh.

**Frontend: React.js. Backend: Node.js + Express.js.** Giao diện điện ảnh tiếng Việt với 35 phim thật, lịch chiếu/ghế/combo mô phỏng, checkout giả lập, QR và Dashboard. Dự án học thuật của Nhóm 7, không thu tiền thật.

## Chạy full stack

Node 22.12+ (CI Node 24):

```sh
npm ci
# Sao chép .env.example -> .env, đặt secret/mật khẩu quản trị riêng.
npm run dev
```

React: `http://localhost:5173/hoa-hoa-cinema/`; Express API: `http://localhost:3001/api/health`. Vite proxy API khi phát triển. Bản production local: `npm run build` rồi `npm start`, mở `http://localhost:3001/hoa-hoa-cinema/` để dùng UI/API cùng origin.

`SESSION_SECRET` ít nhất 32 ký tự ngẫu nhiên; `ADMIN_PASSWORD` ít nhất 12 ký tự. Không cấu hình mật khẩu thì admin bị khóa. Secret/database URL chỉ ở server, không dùng tiền tố `VITE_`. Xem [.env.example](.env.example).

Không có `DATABASE_URL`: file server lưu đơn và danh mục qua restart, chỉ dùng một tiến trình. Có PostgreSQL: transaction/row lock chống tranh ghế giữa các tiến trình, bảng trong schema private, không mở anon/authenticated. Giữ chỗ/giá/quyền sở hữu đều được xác minh trong Express, không tin giá hoặc owner do client gửi.

## Tính năng

- React component, JSX, hooks và context; tìm kiếm/lọc/sắp xếp/lưu phim, chi tiết và trailer chỉ tải sau khi chọn phát.
- 35 phim thật với 70 ảnh lưu kèm nguồn; 30 phim mở suất demo, 5 phim sắp mở suất demo.
- 3 rạp mô phỏng, 12 phòng × 80 ghế, giữ 5 phút, tối đa 8 ghế, hủy/hết hạn, chống trùng phiên khách.
- Combo và snapshot giá; VNPAY/MoMo/thẻ giả lập, từ chối/thử lại, checkout idempotent; QR tải PNG/in vé.
- Dashboard React đăng nhập qua Express; quản lý phim, suất/trùng lịch, đơn, combo và phòng. Offline build có Dashboard thực hành riêng, không giả danh quyền admin thật.
- Bố cục responsive desktop, iPad, iPhone, Android. Phiên khách HttpOnly giữ quyền xem vé trên cùng trình duyệt; chưa có tài khoản khách/email.

## Kiểm thử

```sh
npm test
npm run build
npx playwright install chromium
npm run test:fullstack
npm run build:offline
npm run test:e2e
```

Preview offline cổng 4173 để chạy `npm run test:a11y` / `npm run capture`. `npm run test:postgres` cần PostgreSQL test rỗng với `TEST_DATABASE_URL`, chỉ dùng database disposable. CI chạy unit/API, PostgreSQL concurrency, React + Express thật và hồi quy responsive offline. Trạng thái PASS phải xem ở PR/CI thực tế.

## Online và hosting miễn phí

[Website Pages](https://gapro8388.github.io/hoa-hoa-cinema/) là bản demo đã xuất bản; chỉ được gọi là React khi metadata `deployment.json` xác nhận v3. GitHub Pages không chạy Node/Express. Build `npm run build:offline` dùng IndexedDB có banner **chưa kết nối Express**, không tự chuyển offline khi API lỗi.

Bản đầy đủ chuẩn bị tại [render.yaml](render.yaml): Render Free phục vụ React + Express cùng origin, PostgreSQL riêng Nhóm 7 để giữ dữ liệu qua restart/redeploy. Chưa có tài khoản hosting/database hoặc URL backend được cấu hình, nên không tuyên bố backend đã online. Không thuê VPS. PR mới cần review trước merge; bản v2 đã merge qua PR #3.

Chi tiết API, bảo mật, database, giới hạn Free, triển khai và cấu trúc phục vụ báo cáo: **[React + Express](docs/react-express.md)**. [Nghiệm thu v2](docs/premium-acceptance.md) là bằng chứng lịch sử, không thay cho kiểm thử v3. [README v2](docs/premium-v2-readme.md) được lưu để đối chiếu.

## Nguồn nội dung

Tư liệu TMDB/YouTube chỉ tham khảo đồ án phi thương mại; quyền ảnh thuộc chủ sở hữu phim, không thuộc MIT của source. [Quyền ảnh](public/media/NOTICE.md), [nguồn từng ảnh](public/media/sources.json). Một số phông nền crop từ poster; trailer nhúng từ kênh gốc, không mirror. Không cần TMDB API key với snapshot. Lịch, tuổi hướng dẫn, rạp, giá, sản phẩm và thanh toán đều mô phỏng; vé QR không có giá trị vào rạp.

Migration Supabase normalized v1 trong `supabase/` được giữ làm tài liệu; persistence mà Express v3 dùng nằm tại `server/migrations/`. Chưa nối Supabase Auth, email, cổng tiền thật, hóa đơn/hoàn tiền hoặc check-in. Không đưa dữ liệu cá nhân hoặc thanh toán thật vào đồ án.
