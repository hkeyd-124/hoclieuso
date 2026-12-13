# Giai đoạn 2 — Phân quyền một Admin duy nhất

## Phạm vi

- Backend xác minh Firebase ID Token bằng Firebase Admin SDK.
- Quyền quản trị được xác định bằng Firebase Custom Claim `admin: true`.
- Endpoint bootstrap chỉ cấp quyền cho đúng UID **và** email được cấu hình trên Vercel.
- Firestore document `_system/admin` là khóa singleton để luồng bootstrap không thể cấp Admin cho UID thứ hai.
- API quản trị kiểm tra Custom Claim; không tin trường `role` do client gửi hoặc tự ghi trong Firestore.

## Biến môi trường Vercel

Giữ các biến Firebase Admin hiện có và bổ sung:

| Tên | Mục đích |
|---|---|
| `ADMIN_UID` | UID Firebase chính xác của tài khoản chủ sở hữu |
| `ADMIN_EMAIL` | Email đã xác minh của tài khoản đó |
| `ADMIN_BOOTSTRAP_SECRET` | Bí mật ngẫu nhiên dài, chỉ dùng khi bootstrap |

Không đưa các giá trị này vào GitHub, frontend, query string hoặc log. Không gửi Secret cho người khác.

## Quy trình khởi tạo

1. Hoàn tất Giai đoạn 1, tạo/đăng nhập tài khoản chủ sở hữu bằng Firebase Authentication.
2. Xác minh email của tài khoản.
3. Lấy UID chính xác từ Firebase Authentication.
4. Đặt `ADMIN_UID`, `ADMIN_EMAIL`, `ADMIN_BOOTSTRAP_SECRET` trong Vercel Project Settings → Environment Variables cho Production (và Preview nếu cần kiểm thử riêng).
5. Gọi `POST /api/admin/bootstrap` từ công cụ tin cậy ở phía máy quản trị. Gửi Firebase ID Token trong header `Authorization: Bearer <ID_TOKEN>` và secret trong header `x-admin-bootstrap-secret`. Không gọi endpoint này từ mã frontend và không lưu secret trong trình duyệt.
6. Sau khi nhận kết quả thành công, đăng xuất/đăng nhập lại để Firebase phát hành ID Token mới có Custom Claim.
7. Kiểm tra `GET /api/admin/me` với ID Token mới.

Ví dụ request:

```http
POST /api/admin/bootstrap
Authorization: Bearer <FIREBASE_ID_TOKEN>
x-admin-bootstrap-secret: <ADMIN_BOOTSTRAP_SECRET>
```

## Bảo vệ và vận hành

- Không có endpoint nhận UID tùy ý để cấp quyền.
- Bootstrap yêu cầu đồng thời secret phía máy chủ, ID Token hợp lệ, email đã xác minh, UID khớp và email khớp.
- Khóa `_system/admin` được tạo bằng Firestore transaction; nếu đã gắn với UID khác, bootstrap từ chối.
- API quản trị dùng `verifyIdToken(token, true)` và kiểm tra `admin === true`.
- Không dùng Firestore field `role` làm căn cứ phân quyền.
- Không xóa document `_system/admin` hoặc tự chỉnh Custom Claims thủ công trong Firebase Console nếu chưa có quy trình chuyển giao Admin được kiểm soát.
- Firebase Admin SDK bỏ qua Firestore Security Rules; mọi API dùng Admin SDK phải tự kiểm tra quyền.
- Giai đoạn 1 chưa có trong repository tại thời điểm triển khai phần này; endpoint bootstrap chỉ có thể dùng sau khi Authentication được nối vào frontend.

## Kiểm thử

Chạy `npm test` để kiểm tra các hàm chính sách thuần. Kiểm thử Firebase/Vercel thực tế cần cấu hình môi trường dự án và tài khoản test riêng.
