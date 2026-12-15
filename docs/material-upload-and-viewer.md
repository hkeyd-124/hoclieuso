# Luồng upload và xem học liệu

## Luồng hiện tại
1. Admin chọn file và vị trí hiển thị trong Admin Panel.
2. Backend xác minh quyền Admin, tạo presigned PUT URL có thời hạn ngắn.
3. Trình duyệt tải file trực tiếp lên bucket R2 private.
4. Backend xác minh object bằng HeadObject, kiểm tra cây danh mục, sau đó tạo document trong `materials` và `content_placements`.
5. Học sinh/khách mở `/viewer?id=...`; backend kiểm tra trạng thái xuất bản, visibility và placement trước khi cấp presigned GET URL 5 phút.

## Quyền truy cập
- `public`: khách có thể xem khi có placement công khai đang active và published.
- `members`: cần Firebase ID token hợp lệ.
- Chỉ PDF, JPEG, PNG, WEBP, GIF, MP4 và WEBM được hiển thị inline. Định dạng khác chỉ tải xuống để tránh render nội dung HTML/SVG không tin cậy.
- Bucket R2 phải giữ private. Không bật public bucket hoặc r2.dev.

## Cấu hình R2 CORS (thủ công một lần)
Vì upload dùng trình duyệt tải trực tiếp tới R2, bucket cần CORS cho origin website Vercel:
- Allowed origins: domain production và preview domain được phép sử dụng (không dùng wildcard nếu không cần).
- Allowed methods: PUT, GET, HEAD.
- Allowed headers: Content-Type.
- Expose headers: ETag.
- Max age: 3600.

Không chia sẻ Access Key ID hoặc Secret Access Key trong frontend. Chỉ backend Vercel được giữ các biến R2.
