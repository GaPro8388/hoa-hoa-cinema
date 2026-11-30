# Nghiệm thu giao diện Premium v2

## Phạm vi

Hoà Hoà Cinema, Nhóm 7. Chủ nhiệm Phạm Phước Hòa; thành viên Phạm Tuấn Anh. Website mô phỏng học thuật với ngôn ngữ thiết kế điện ảnh, không phải hệ thống rạp thương mại đang vận hành. Không sử dụng mã nguồn, runner, VPS, database hoặc khóa của TTTM-app.

## Chức năng

- 35 phim thật; tên Việt/Anh, năm, thời lượng, thể loại, đạo diễn, diễn viên, tóm tắt biên soạn và nguồn TMDB. 30 phim mở suất demo, 5 phim trong bộ sưu tập sắp mở suất. Trạng thái này không mô tả lịch phát hành thật.
- Poster và phông nền được lưu kèm nguồn để hiển thị ổn định. Phông nền cắt từ poster được ghi rõ trong trang nguồn. 35 liên kết trailer đã kiểm tra qua YouTube oEmbed, có tiêu đề và kênh phát hành trong bằng chứng kiểm tra.
- Trang chủ spotlight, thư viện tìm kiếm/lọc/sắp xếp, phim đã lưu, chi tiết phim, trailer có bước đồng ý tải YouTube, lịch 7 ngày tự nối tiếp.
- 3 rạp mô phỏng, 12 phòng, 80 ghế mỗi phòng; ghế thường/VIP/đôi, chọn tối đa 8, thao tác bàn phím, giữ chỗ 5 phút, hủy và hết hạn.
- 4 combo; giá theo danh mục và snapshot tại xác nhận. Thanh toán VNPAY/MoMo/thẻ chỉ mô phỏng, có tình huống thất bại rồi thử lại; không nhập số thẻ, không chuyển tiền.
- Vé QR, tải PNG, in vé, lưu qua reload trên thiết bị. QR có nhãn HHC_DEMO_ONLY và không phải vé có chữ ký để vào rạp.
- Dashboard gồm tổng quan, biểu đồ theo rạp, phim (thêm/sửa/ẩn), suất chiếu (thêm/mở/đóng và kiểm tra trùng), đơn, combo (giá/trạng thái), phòng (mở/đóng).

## Kiểm chứng local

- Node/PGlite: 16 test PASS, gồm kiểm tra migration, RLS, nghiệp vụ giữ ghế, tổng combo, snapshot giá, retry và trạng thái.
- Playwright: 36 test PASS trên desktop 1440×1000, iPad Mini 768×1024, iPhone 13 390×664 theo profile Playwright và Pixel 7 393×727 theo profile Playwright. Đây là mô phỏng viewport/touch trên Chromium, không phải thử trên thiết bị vật lý hoặc chứng nhận Safari.
- 36 ảnh chụp: 9 trang/bước × 4 cấu hình. Script kiểm tra ảnh giải mã thành công và không có tràn ngang toàn trang. Sơ đồ ghế trên màn hình hẹp cuộn trong vùng riêng.
- Axe trên 8 trang chính: không còn lỗi serious/critical theo bộ quy tắc WCAG 2 A/AA và 2.1 AA đã chạy. Đây không phải chứng nhận tuân thủ WCAG toàn diện.
- Nguồn media: 35 poster, 35 phông nền và 35 trailer truy cập được tại thời điểm kiểm tra. Một số phông nền dùng cùng hình poster theo dạng crop, được ghi nhãn nguồn.

Chạy lại: `npm test`, `npm run build`, `npm run test:e2e`. Mở preview rồi chạy `npm run test:a11y` và `npm run capture`. `npm run audit:media` cần mạng để kiểm tra các URL gốc; `scripts/cache-artwork.mjs` tạo cache kèm nguồn, không cần API key.

## Giới hạn vận hành

Dữ liệu đặt vé và Dashboard nằm trong IndexedDB trên trình duyệt, cùng origin. Không có Auth thật, đồng bộ đa thiết bị, hoàn tiền, hóa đơn, check-in cửa rạp hoặc cổng thanh toán thật. SQL Supabase vẫn là phần nền tảng chuẩn bị, chưa nối với UI mới. Không đưa thông tin cá nhân hoặc thanh toán thật vào demo. Dữ liệu v1 được giữ riêng, không xóa khi mở v2.

Website chỉ được coi là đã cập nhật online sau khi workflow Pages thành công và kiểm tra trình duyệt tại URL công khai. PR v2 chờ review; không tự merge.
