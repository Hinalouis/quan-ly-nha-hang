# quan-ly-nha-hang
Hệ thống quản lý nhà hàng

## Marketing · The Bay Poster Studio

Tạo poster thể thao, lịch chiếu phim và thiết kế tự do trong [marketing/poster-studio](marketing/poster-studio). Các thư viện, logo và ảnh nền nằm trong repo.

Từ thư mục gốc, chạy máy chủ cục bộ với Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory marketing/poster-studio
```

Mở [Poster Studio](http://127.0.0.1:8080/) hoặc [khung tự do](http://127.0.0.1:8080/kit.html). Xem [hướng dẫn lưu và chuyển tuần](marketing/poster-studio/HUONG-DAN.txt).

Dữ liệu lưu trong trình duyệt theo địa chỉ truy cập. Giữ nguyên địa chỉ và cổng khi mở lại. Dùng JSON để chuyển lịch từ trang cũ. Repo chưa có máy chủ dữ liệu, đăng nhập hay phân quyền. Cần thiết lập kiểm soát truy cập trước khi triển khai cho nhân viên.

Chạy kiểm thử với Node.js 20 trở lên bằng `node --test`.

### Chỉnh sửa poster và menu

- Nút **Chỉnh từng phần** cạnh poster mở bảng chỉnh đối tượng riêng: chọn tiêu đề, logo, ảnh, chữ, nền hoặc khung; kéo để di chuyển hoặc kéo các điểm xanh để thay đổi kích thước. Bỏ giữ tỷ lệ để chỉnh rộng/cao độc lập; có tọa độ X/Y, căn giữa và đặt lại từng phần. Chữ có font/màu riêng. Các chỉnh sửa được lưu vào bản nháp và khi xuất poster.

- Trong Sports Events / Movie Nights, mở tab Thiết kế để chọn font và màu chữ tiêu đề/nội dung, tải nền và căn chỉnh nền. Nút Theo mẫu phục hồi kiểu chữ gốc; Về giữa đặt lại vị trí nền.
- Tải ảnh riêng trong tab Thiết kế để thêm một lớp ảnh có thể kéo, phóng to hoặc xóa trong Lớp thiết kế. Khung tự do (`kit.html`) hỗ trợ thêm chữ, ảnh, nền, chỉnh từng đối tượng và xuất ảnh hoặc JSON.
- Menu QR dịch cả 12 món trong nhóm Smoothies & Juice sang các ngôn ngữ đã có; bản gốc tiếng Anh vẫn hiện bên dưới tên đã dịch.

## Cloudflare Workers

[Poster Studio](https://quan-ly-nha-hang.ngocanhle2406.workers.dev/) dùng Workers Static Assets. Workers Builds chạy `npx wrangler deploy` từ thư mục gốc của nhánh `main`. Thư mục được xuất bản là `marketing/poster-studio`.

### Đơn hàng và ảnh AI

- `/pos/` lưu đơn, bàn, kho và thiết lập ở localStorage của trình duyệt. Menu mẫu tháng 6/2025. Kiểm tra giá và thông tin thanh toán trước khi bán. Dùng chức năng sao lưu trước khi khôi phục dữ liệu từ nơi khác.
- `/ai/` tự lưu nháp trên thiết bị. Bấm Request để gửi mô tả đến Workers AI (FLUX.1 Schnell). Tối đa 10 yêu cầu/ngày cho toàn website theo giờ Việt Nam, tính cả lượt lỗi. Trang công khai nên khách cũng có thể dùng hạn mức. Lịch sử và ảnh đã nhận lưu tại trình duyệt.
- Worker sử dụng Durable Object ImageQueue. Mỗi yêu cầu có mã truy xuất ngẫu nhiên riêng, cần giữ kín. Máy chủ xóa mô tả sau khi xử lý và lên lịch xóa kết quả sau 24 giờ. Dùng lệnh `npx wrangler dev` nếu cần chạy thử API, thay vì chỉ chạy máy chủ tĩnh. Workers AI sử dụng tài nguyên tài khoản Cloudflare.
