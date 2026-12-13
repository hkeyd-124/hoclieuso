# hoclieuso

Ứng dụng web lưu trữ học liệu (PDF, hình ảnh, video) — phân loại theo **Lớp → Môn → Chương → Bài**.

> Đây là **khung source (skeleton)**. Chưa có code nghiệp vụ.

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
│   │   ├── index.html          # Admin Dashboard
│   │   ├── materials.html      # Quản lý tài liệu
│   │   ├── categories.html     # Quản lý danh mục
│   │   └── users.html          # Quản lý người dùng
│   └── assets/
│       ├── css/
│       ├── js/
│       │   ├── app.js
│       │   ├── pages/
│       │   ├── components/
│       │   ├── services/
│       │   └── config/
│       └── images/
├── src/                        # BACKEND CORE
│   ├── config/
│   ├── core/
│   ├── services/
│   ├── repositories/
│   ├── infrastructure/
│   └── shared/
├── api/                        # VERCEL API
│   ├── auth/
│   ├── admin/
│   ├── materials/
│   ├── uploads/
│   ├── downloads/
│   └── _lib/
├── tests/
│   ├── unit/
│   └── integration/
├── firestore.rules
├── firestore.indexes.json
├── package.json
├── vercel.json
├── .gitignore
└── README.md
```

## Bắt đầu

```bash
npm install
cp .env.example .env.local   # rồi điền giá trị thật
npm run dev
```

## Ghi chú

- `firestore.rules` và `firestore.indexes.json` hiện là **khung tối thiểu** (deny-all).
  Bản đầy đủ nằm trong tài liệu đặc tả kỹ thuật của dự án.
- Không commit `.env.local` hay service account JSON.
