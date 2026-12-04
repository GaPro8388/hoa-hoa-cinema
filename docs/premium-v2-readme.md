# HOÀ HOÀ CINEMA · Premium v2

**[Mở website online](https://gapro8388.github.io/hoa-hoa-cinema/)** · Đồ án Nhóm 7 · Chủ nhiệm **Phạm Phước Hòa** · Thành viên Phạm Tuấn Anh.

Giao diện điện ảnh tiếng Việt với 35 phim có thật, hình tham khảo và trailer, đặt vé bốn bước và Dashboard thực hành. Đây là **mô phỏng học thuật**, không phải dịch vụ bán vé thương mại. Thanh toán không thu tiền, QR không có giá trị vào rạp.

## Trải nghiệm

- Spotlight phim, thư viện 35 phim, tìm kiếm không dấu, lọc/sắp xếp và lưu phim yêu thích.
- Trang chi tiết: tên Việt/Anh, năm, thời lượng, thể loại, đạo diễn, diễn viên và giới thiệu. Trailer YouTube chỉ tải sau thao tác của người dùng; có liên kết mở trực tiếp dự phòng.
- Lịch 7 ngày nối tiếp, 3 rạp giả lập, 12 phòng × 80 ghế. Chọn ghế thường/VIP/đôi, tối đa 8 ghế, giữ 5 phút, hủy/hết hạn và chống trùng giữa các tab cùng origin bằng giao dịch IndexedDB.
- Combo bắp nước, tổng tiền minh bạch, snapshot giá, thanh toán VNPAY/MoMo/thẻ **giả lập** với kịch bản thành công hoặc bị từ chối rồi thử lại.
- Vé QR, tải PNG, in vé, xem lại qua reload trên thiết bị. Danh tính demo lưu local, không phải đăng nhập thật.
- Dashboard: tổng quan, biểu đồ theo rạp, thêm/sửa/ẩn phim, lịch chiếu, đơn, giá/trạng thái combo và phòng. Khu vực công khai để thực hành trên dữ liệu trình duyệt, không phải phân quyền quản trị thật.

## Chạy và kiểm tra

Node.js 22+ (CI dùng 24):

```sh
npm ci
npm run dev
```

Mở đường dẫn được in ra, có `/hoa-hoa-cinema/`. Bản đóng gói: `npm run build` rồi `npm run preview`. Sau khi cài thư viện, hình đã được lưu trong dự án nên demo local không cần CDN; trailer vẫn cần Internet. Không mở `index.html` qua `file://`. Chưa có service worker cho tải lại trang Pages khi mất mạng.

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Mở preview tại cổng 4173 để chạy `npm run test:a11y` và `npm run capture`. Đổi cổng bằng `PREVIEW_PORT` cho kiểm thử; ảnh dùng `DEMO_URL` và `SCREENSHOT_DIR` để đổi đích và thư mục lưu. CI kiểm thử cả PostgreSQL 17 bằng hai session với `npm run test:postgres` trên database test rỗng, dùng một lần. Không chạy fixture test trên database thật.

Chi tiết tiêu chí, phạm vi và kết quả local: [nghiệm thu Premium v2](docs/premium-acceptance.md). Số test cụ thể, SHA và trạng thái CI có trong PR và báo cáo của từng bản; không mặc nhiên xem có script là đã PASS.

## Nội dung và hình ảnh

Phim thật; lịch chiếu, độ tuổi hướng dẫn, rạp, giá và doanh thu là mô phỏng. 30 phim mở suất demo, 5 phim sắp mở suất demo; đây không phải thông báo khởi chiếu thật.

Hình tham khảo TMDB dùng trong đồ án phi thương mại, bản quyền thuộc hãng phim/chủ sở hữu, **không thuộc giấy phép MIT của mã nguồn**. Xem [thông báo quyền hình](public/media/NOTICE.md) và [nguồn từng ảnh](public/media/sources.json), hoặc mục “Về dự án & nguồn nội dung” trên website. Một số backdrop là crop từ poster, được ghi nhãn. Nội dung giới thiệu Việt được biên soạn ngắn cho demo; trailer giữ trên kênh YouTube gốc, không mirror video. Không tuyên bố có quyền chiếu hoặc phân phối các phim.

Không cần TMDB API key để chạy snapshot dữ liệu đã tuyển chọn. `npm run audit:media` kiểm tra URL ảnh gốc và YouTube oEmbed; `npm run cache:artwork` tải lại cache kèm nguồn. Không commit token hoặc dữ liệu người dùng thật. Chuyển sang kinh doanh cần quyền nội dung và cấu hình vận hành phù hợp.

## Xuất bản và review

Mã nguồn v2 trên nhánh `hhc/premium-cinema-v2`, tạo PR vào `main` và review trước merge. Không tự merge. Demo có thể được xuất bản riêng từ `gh-pages` bằng snapshot build đã qua CI; `deployment.json` ghi source SHA và bằng chứng CI.

Quy trình cập nhật: kiểm thử source → build → đưa nội dung `dist/`, `.nojekyll` và thông tin nguồn lên `gh-pages` → chờ Pages deployment PASS → kiểm tra website công khai bằng trình duyệt và ảnh chụp. Workflow từ `main` sau review cũng được giữ trong `.github/workflows/pages.yml`.

## Kiến trúc và giới hạn

Vanilla JS + Vite, QRCode, IndexedDB, Playwright, PGlite và PostgreSQL trong CI. Không có Auth/Supabase live, cổng thanh toán thật, email, hoàn tiền hoặc check-in vào rạp. Migration Supabase là phần chuẩn bị: [hướng dẫn](docs/supabase.md), [báo cáo/ERD](docs/academic.md). V2 giữ bộ nhớ riêng, không xóa dữ liệu v1.

Mã và tài nguyên chỉ phục vụ `GaPro8388/hoa-hoa-cinema`; dùng GitHub Pages và GitHub-hosted runner, không thuê VPS và không dùng tài nguyên TTTM-app.
