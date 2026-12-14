# hoclieuso

Ứng dụng web lưu trữ và tổ chức học liệu số — phân loại theo **Cấp học → Lớp → Môn → Chương → Bài học (tùy chọn)**.

> Repository được triển khai theo từng giai đoạn. Xem tài liệu schema và rollout trước khi triển khai Firestore production.

## Kiến trúc

- **Firebase Authentication** — Email/Password, Google, xác minh email.
- **Firestore** — hồ sơ, cấu trúc giáo dục, metadata học liệu, liên kết nhiều vị trí và dữ liệu kiểm tra.
- **Firestore Security Rules + Custom Claims** — guest/student đọc theo visibility; Admin được xác thực bằng Custom Claim phía server.
- **Cloudflare R2** — bucket private, lưu file thực.
- **Vercel API** — xác thực, quản trị dữ liệu và cấp presigned URL sau khi kiểm tra quyền.
- **Frontend** — HTML/CSS/JS thuần trong `public/`.

## Cây thư mục

```
hoclieuso/
├── public/
├── src/
├── api/
├── tests/
├── docs/
│   ├── phase-2-admin-setup.md
│   ├── firestore-schema.md
│   └── firestore-rollout.md
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── package.json
└── vercel.json
```

## Firestore design

Schema chính thức nằm tại [docs/firestore-schema.md](docs/firestore-schema.md).

- Curriculum collections: `education_levels`, `grades`, `subjects`, `chapters`, `lessons`.
- Content collections: `materials`, `content_placements`.
- Online assessment collections: `assessments`, `assessment_questions`, `assessment_attempts`.
- User/system collections: `users`, `_system`, `activity_logs`.
- Lessons are optional; content can be attached directly to a chapter.
- One material/assessment can appear in multiple locations through `content_placements`, without duplicating the source record or R2 object.
- Guests can read published `public` content. Signed-in users can also read published `members` content.
- Downloadable exams are materials with `type: "exam"`; online exams use the assessment collections.

## Firebase configuration

The Firebase deployment configuration points to:
- `firestore.rules`
- `firestore.indexes.json`

Review [docs/firestore-rollout.md](docs/firestore-rollout.md) before deploying. Deploying Rules replaces the current Firebase Console Rules; confirm the target Firebase project and back up existing Rules first.

From a trusted environment with Firebase CLI configured for the intended project:

```bash
firebase use <firebase-project-id>
firebase deploy --only firestore:rules,firestore:indexes
```

## Firebase Web App

Configure `public/assets/js/config/firebase.js` with the public Firebase Web App configuration from Firebase Console → Project settings → General → Your apps.

Never put Firebase Admin private keys, R2 secrets, or `ADMIN_BOOTSTRAP_SECRET` in frontend code or GitHub.

## Admin authorization

- Admin authorization uses Firebase Custom Claim `admin: true`, configured `ADMIN_UID` + `ADMIN_EMAIL`, and the singleton `_system/admin` lock.
- Never trust a client-provided Firestore `role` field for authorization.
- Firebase Admin SDK bypasses Firestore Rules; every privileged API must enforce authorization itself.

## File storage

- R2 bucket must remain private.
- Firestore stores `storageKey` / `thumbnailKey`, not public URLs or presigned URLs.
- Backend checks status and visibility before issuing short-lived presigned download URLs.

## Current scope

This Firestore foundation adds the canonical schema documentation, Rules, index definitions, and Firebase CLI config. It does not yet create Firestore documents, Admin CRUD APIs/UI, R2 upload/download endpoints, or online assessment endpoints.

## Local development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```
