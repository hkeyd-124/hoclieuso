# hoclieuso

Ứng dụng web lưu trữ học liệu (PDF, hình ảnh, video) — phân loại theo **Lớp → Môn → Chương → Bài**.

> Repository đang được triển khai theo từng giai đoạn. Các phần chưa triển khai được ghi rõ trong roadmap/tài liệu tương ứng.

## Kiến trúc

- **Firebase Authentication** — đăng ký email/mật khẩu, Google, xác minh email.
- **Firestore** — người dùng, cây danh mục, metadata tài liệu.
- **Firestore Security Rules + Custom Claims** — phân quyền `admin` / `student`.
- **Cloudflare R2** (bucket private) — lưu file thật.
- **Vercel API** — cấp Presigned PUT/GET URL sau khi kiểm tra quyền.
- **Frontend** — HTML/CSS/JS thuần trong `public/`.

## Cây thư mục

```
hoclieuso/
├── public/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── library.html
│   ├── viewer.html
│   ├── admin/
│   └── assets/
├── src/
├── api/
├── tests/
├── docs/
├── firestore.rules
├── firestore.indexes.json
├── package.json
├── vercel.json
└── README.md
```

## Giai đoạn 1 — Firebase Authentication

Đã triển khai giao diện và luồng đăng ký/đăng nhập Email + Password, Google popup, xác minh email, gửi lại email xác minh, quên mật khẩu, duy trì phiên Firebase và đăng xuất.

### Cấu hình Firebase Web App

Mở `public/assets/js/config/firebase.js` và thay các giá trị mẫu bằng cấu hình Web App lấy tại Firebase Console → Project settings → General → Your apps → SDK setup and configuration.

- `apiKey`: Firebase Web API Key.
- `authDomain`: thường có dạng `<project-id>.firebaseapp.com`.
- `projectId`: Firebase Project ID.
- `appId`: Firebase Web App ID.

Đây là cấu hình Firebase Web công khai dành cho trình duyệt, không phải Firebase Admin private key. Tuyệt đối không đặt service account JSON, `FIREBASE_PRIVATE_KEY`, R2 secret hoặc `ADMIN_BOOTSTRAP_SECRET` ở file này.

### Firebase Console checklist

1. Authentication → Sign-in method: bật Email/Password và Google.
2. Authentication → Settings → Authorized domains: thêm domain Production của Vercel.
3. Kiểm tra email template xác minh và đặt lại mật khẩu.
4. Dùng tài khoản thử nghiệm để kiểm tra đăng ký, xác minh, đăng nhập và đăng xuất.

### Hành vi bảo vệ trang

- `/dashboard.html`, `/library.html`, `/viewer.html`: yêu cầu phiên đăng nhập và email đã xác minh.
- `/admin/*`: ngoài xác thực còn gọi `GET /api/admin/me` để backend kiểm tra Custom Claim Admin.
- Người dùng đăng ký thông thường không thể tự cấp quyền Admin.
- Chưa tạo hồ sơ Firestore trong giai đoạn này; hồ sơ và role sẽ được xử lý ở Giai đoạn 3 bằng backend/Firestore Rules. Không tin role do client gửi.

## Bắt đầu

Frontend sử dụng Firebase modular SDK qua CDN của Google; không cần thêm Firebase Web SDK vào bundle. Backend vẫn sử dụng Firebase Admin SDK.

```bash
npm install
npm run dev
```

## Các giai đoạn

- Giai đoạn 0: trang chủ và cấu hình deploy nền tảng.
- Giai đoạn 1: Firebase Authentication. Xem checklist cấu hình ở trên.
- Giai đoạn 2: nền tảng phân quyền một Admin duy nhất. Xem [hướng dẫn cấu hình](docs/phase-2-admin-setup.md).
- Giai đoạn 3 trở đi: Firestore nghiệp vụ, R2 và các giao diện.

## Bảo mật

- Không commit `.env.local`, Firebase service account JSON, R2 secret hoặc bất kỳ secret nào.
- Không dùng trường `role` do trình duyệt gửi làm căn cứ phân quyền.
- Firebase Admin SDK bỏ qua Firestore Security Rules; mọi API dùng Admin SDK phải tự kiểm tra quyền.
- `firestore.rules` hiện vẫn deny-all cho đến khi hoàn thành Giai đoạn 3.
