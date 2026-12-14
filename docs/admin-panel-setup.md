# Admin Panel — triển khai và cấu hình

## Tính năng trong PR
- Quản lý trực tiếp cấp học, lớp, môn, chương và bài học tùy chọn.
- Danh mục được lưu trong các collection Firestore đã thống nhất.
- Upload một file hoặc nhiều file trong một lượt.
- Một file có thể được gắn vào nhiều vị trí học tập.
- File được PUT lên R2 private bằng presigned URL ngắn hạn; backend xác minh object trước khi tạo metadata và content placements.
- Mọi API quản trị gọi `requireAdmin`; không tin quyền từ giao diện.

## Vercel Environment Variables
Các biến R2 hiện có cần được khai báo ở Production (và Preview nếu muốn thử preview):
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`

Không đưa các giá trị bí mật vào source code hoặc gửi chúng qua chat. Sau khi thay đổi biến môi trường, tạo deployment mới.

## CORS cho R2
Upload chạy trực tiếp từ trình duyệt lên bucket nên bucket cần CORS cho domain website. Trong Cloudflare R2 → bucket `hoclieuso` → Settings → CORS policy, cấu hình origin đúng domain Vercel production đang sử dụng (ví dụ `https://hoclieuso-pearl.vercel.app`):

```json
[
  {
    "AllowedOrigins": ["https://hoclieuso-pearl.vercel.app"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Content-Length", "x-amz-*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Nếu dùng domain Preview, thêm chính xác origin preview cần kiểm thử; không dùng wildcard origin cho môi trường production.

## Quy trình upload
1. Trình duyệt gửi metadata và danh sách vị trí lên `POST /api/admin/materials` với action `init`.
2. Backend xác minh Admin và cấp presigned PUT URL (10 phút).
3. Trình duyệt PUT file trực tiếp lên R2.
4. Trình duyệt gọi action `complete`; backend dùng HEAD để xác minh object và kiểm tra quan hệ cấp học/lớp/môn/chương/bài.
5. Backend tạo một `materials` record và nhiều `content_placements` trong một Firestore batch.

## Giới hạn và lưu ý
- Giới hạn mỗi file hiện tại: 500 MB. Đây là giới hạn ứng dụng; cần kiểm tra giới hạn upload của nhà cung cấp và trình duyệt thực tế.
- Upload hàng loạt hiện xử lý tuần tự từng file để dễ xác định file lỗi và tránh tạo tải đột biến.
- Nếu upload R2 thành công nhưng bước hoàn tất Firestore thất bại, object có thể còn lại trong bucket mà chưa có metadata; cần có tác vụ dọn object mồ côi ở giai đoạn vận hành.
- UI upload hiện tạo học liệu ở trạng thái published ngay sau khi xác minh file; lựa chọn quyền xem public/members được lưu trên metadata và placement.
- Trang này chưa triển khai chỉnh sửa metadata, xóa học liệu, gỡ placement, resumable/chunked upload hoặc quản lý đề thi trực tuyến.
- API Admin dùng Firebase Admin SDK, do đó quyền được kiểm tra ở backend; Firestore Rules không thay thế kiểm tra này.
