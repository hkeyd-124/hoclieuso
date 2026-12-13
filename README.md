# hoclieuso

Ứng dụng web lưu trữ học liệu (PDF, hình ảnh, video) — phân loại theo **Lớp → Môn → Chương → Bài**.

> Repository đang được triển khai theo từng giai đoạn. Các phần chưa triển khai được ghi rõ trong roadmap/tài liệu tương ứng.

## Kiến trúc

- **Firebase Authentication** — đăng ký email/mật khẩu, Google, xác minh email
- **Firestore** — người dùng, cây danh mục, metadata tài liệu
- **Firestore Security Rules + Custom Claims** — phân quyền `admin` / `student`
- **Cloudflare R2** (bucket private) — lưu file thật
- **Vercel API** — cấp Presigned PUT/GET URL sau khi kiểm tra quyền
- **Frontend** — HTML/CSS/JS thuần trong `public/`

## Cây thư mục

```
hoclieuso/
├── public/                     # FRONTEND
│   ├── index.html              # Trang chủ
│   ├── login.html              # Đăng nhập
│   ├── register.html           # Đăng ký
│   ├── dashboard.html          # Trang học sinh
│   ├── library.html            # Thư viện học liệu
│   ├── viewer.html             # Xem tài liệu
│   ├── admin/
│   └── assets/
├── src/                        # BACKEND CORE
│   ├── config/
│   ├── core/
│   ├── services/
│   ├── repositories/
│   ├── infrastructure/
│   └── shared/
├── api/                        # VERCEL API
├── tests/
├── docs/
├── firestore.rules
├── firestore.indexes.json
├── package.json
├── vercel.json
└── README.md
```

## Bắt đầu

```bash
npm install
npm run dev
```

## Các giai đoạn

- Giai đoạn 0: trang chủ và cấu hình deploy nền tảng.
- Giai đoạn 1: Firebase Authentication (đang chờ triển khai).
- Giai đoạn 2: nền tảng phân quyền một Admin duy nhất. Xem [hướng dẫn cấu hình](docs/phase-2-admin-setup.md).
- Giai đoạn 3 trở đi: Firestore nghiệp vụ, R2 và các giao diện.

## Bảo mật

- Không commit `.env.local`, Firebase service account JSON, R2 secret hoặc bất kỳ secret nào.
- Không dùng trường `role` do trình duyệt gửi làm căn cứ phân quyền.
- Firebase Admin SDK bỏ qua Firestore Security Rules; mọi API dùng Admin SDK phải tự kiểm tra quyền.
- `firestore.rules` hiện vẫn deny-all cho đến khi hoàn thành Giai đoạn 3.
