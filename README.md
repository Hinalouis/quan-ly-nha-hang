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

## Cloudflare Workers

[Poster Studio](https://quan-ly-nha-hang.ngocanhle2406.workers.dev/) dùng Workers Static Assets. Workers Builds chạy `npx wrangler deploy` từ thư mục gốc của nhánh `main`. Thư mục được xuất bản là `marketing/poster-studio`.
