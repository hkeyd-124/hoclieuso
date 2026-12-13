# Giai đoạn 1 — Kiểm tra Firebase Authentication

## Trước khi kiểm thử trên Production

1. Trong `public/assets/js/config/firebase.js`, thay các giá trị `YOUR_...` bằng Firebase Web App config công khai.
2. Firebase Console → Authentication → Sign-in method: bật Email/Password và Google.
3. Authentication → Settings → Authorized domains: thêm domain Vercel Production (ví dụ `hoclieuso.vercel.app`, dùng đúng domain thực tế của dự án).
4. Đảm bảo email templates cho xác minh và đặt lại mật khẩu được bật.
5. Redeploy Vercel sau khi merge PR.

## Kịch bản kiểm thử

- Mở `/register.html`, tạo tài khoản bằng email mới và mật khẩu ít nhất 8 ký tự.
- Kiểm tra email xác minh, thử nhấn gửi lại email.
- Chưa xác minh: truy cập dashboard/library phải quay về trang đăng nhập và hiển thị nhắc xác minh.
- Xác minh email, nhấn “Tôi đã xác minh email”; phải chuyển đến dashboard.
- Đăng xuất, đăng nhập lại bằng email/mật khẩu.
- Thử “Quên mật khẩu?” và kiểm tra email đặt lại.
- Đăng nhập Google, chọn tài khoản và kiểm tra chuyển trang.
- Truy cập `/admin/` bằng tài khoản học sinh: backend `/api/admin/me` phải từ chối.
- Đăng nhập tài khoản chủ sở hữu: trước khi Bootstrap, trang Admin vẫn phải từ chối; sau khi Bootstrap và đăng nhập lại, `/api/admin/me` mới chấp nhận.

## Phạm vi chưa bao gồm

Giai đoạn 1 không tạo document Firestore cho user và không ghi trường role. Phần này thuộc Giai đoạn 3. Việc đăng ký chỉ tạo Firebase Authentication user; không có cơ chế để người dùng tự cấp Custom Claims.
