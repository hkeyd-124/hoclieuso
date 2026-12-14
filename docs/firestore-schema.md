# Firestore data model — Học Liệu Số

This document is the canonical Firestore schema. Use top-level collections linked by stable IDs; do not nest the entire curriculum tree in parent documents.

## Approved product decisions

- Curriculum: education level → grade → subject → chapter → optional lesson.
- Lessons are optional. Content can be placed directly under a chapter.
- One content item can appear in multiple locations through `content_placements`; its source record and R2 object are stored once.
- Guests can read published public content. Signed-in users can also read published member-only content.
- Exams support downloadable files (`materials` with `type: "exam"`) and online assessments.
- Cloudflare R2 stays private. Firestore stores object keys and metadata, never public object URLs.

## Curriculum collections

### `education_levels/{levelId}`

```js
{
  name: "Trung học cơ sở",
  code: "THCS",
  sortOrder: 2,
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

### `grades/{gradeId}`

```js
{
  name: "Lớp 8",
  gradeNumber: 8,
  levelId: "thcs",
  sortOrder: 8,
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

### `subjects/{subjectId}`

A subject is scoped to a grade. Mathematics in Grade 6 and Mathematics in Grade 7 are separate records.

```js
{
  name: "Hóa học",
  code: "CHEMISTRY",
  levelId: "thcs",
  gradeId: "grade_8",
  icon: "flask-conical",
  sortOrder: 3,
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

### `chapters/{chapterId}`

```js
{
  name: "Một số hợp chất vô cơ",
  levelId: "thcs",
  gradeId: "grade_8",
  subjectId: "chemistry_8",
  description: "Acid, Base, Oxide và Muối",
  sortOrder: 1,
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

### `lessons/{lessonId}` (optional)

```js
{
  name: "Acid",
  levelId: "thcs",
  gradeId: "grade_8",
  subjectId: "chemistry_8",
  chapterId: "inorganic_8",
  sortOrder: 1,
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp()
}
```

## Content collections

### `materials/{materialId}`

One canonical record and one R2 object reference per material.

```js
{
  title: "Bài tập về Acid",
  description: "Bài tập vận dụng kiến thức về Acid",
  type: "worksheet",
  format: "pdf",
  fileName: "bai-tap-acid.pdf",
  mimeType: "application/pdf",
  fileSize: 2048000,
  storageKey: "materials/abc123.pdf",
  thumbnailKey: null,
  tags: ["acid", "hoa-hoc", "bai-tap"],
  difficulty: "basic",
  academicYear: "2026-2027",
  semester: 1,
  status: "published",
  visibility: "public",
  uploadedBy: "ADMIN_UID",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  publishedAt: serverTimestamp(),
  downloadCount: 0,
  viewCount: 0
}
```

Allowed `type`: `document`, `image`, `video`, `exam`, `worksheet`, `presentation`, `other`.

Allowed `difficulty`: `basic`, `intermediate`, `advanced`.

Allowed `status`: `draft`, `uploading`, `ready`, `published`, `archived`.

Allowed `visibility`: `public`, `members`.

The `format` field records the actual format, e.g. `pdf`, `docx`, `pptx`, `jpg`, `png`, `mp4`, `link`, `interactive`. Optional metadata may be omitted when irrelevant. Never store a presigned URL in Firestore.

### `content_placements/{placementId}`

One document represents one location where a material or assessment is displayed.

```js
{
  contentType: "material", // "material" | "assessment"
  contentId: "material_abc123",
  levelId: "thcs",
  gradeId: "grade_8",
  subjectId: "chemistry_8",
  chapterId: "chapter_acid",
  lessonId: null, // null means directly under chapter
  sortOrder: 1,
  status: "active",
  contentStatus: "published",
  visibility: "public",
  allowGuest: true, // required for assessment placements; ignored for materials
  createdAt: serverTimestamp(),
  createdBy: "ADMIN_UID"
}
```

Rules:
- A content item can have multiple placements.
- Do not duplicate its R2 object or parent document.
- Removing a placement does not delete the parent content.
- Backend validates that referenced curriculum documents exist and belong to the same hierarchy.
- Backend prevents duplicate placements for the same content and exact location; Firestore has no native unique constraint.
- Backend mirrors `contentStatus` and `visibility` from the parent. For assessment placements it also mirrors `allowGuest`; a public assessment placement is guest-readable only when `allowGuest == true`.
- On unpublish/archive or visibility changes, update or deactivate every placement in a controlled server-side operation.
- `lessonId` is either a valid lesson under `chapterId`, or explicit `null`.

## Online assessments

A downloadable exam is a material with `type: "exam"`. An online exam uses these collections.

### `assessments/{assessmentId}`

```js
{
  title: "Kiểm tra chương Acid",
  description: "Bài kiểm tra kiến thức Acid",
  durationMinutes: 30,
  totalPoints: 10,
  status: "published",
  visibility: "public",
  allowGuest: true,
  allowRetake: true,
  maxAttempts: 0, // 0 means unlimited; enforce in backend
  shuffleQuestions: true,
  shuffleOptions: true,
  createdBy: "ADMIN_UID",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  publishedAt: serverTimestamp()
}
```

### `assessment_questions/{questionId}`

Server-only collection. Store answer keys here; never return them to a guest/student before submission.

```js
{
  assessmentId: "exam_acid_01",
  type: "multiple_choice",
  question: "Dung dịch Acid làm quỳ tím chuyển màu gì?",
  options: ["Đỏ", "Xanh", "Tím", "Không đổi màu"],
  correctAnswer: "A",
  explanation: "Acid làm quỳ tím chuyển đỏ.",
  points: 1,
  sortOrder: 1
}
```

Planned question types: `multiple_choice`, `multiple_select`, `true_false`, `short_answer`, `essay`. Backend returns a sanitized projection without answer keys and performs scoring itself.

### `assessment_attempts/{attemptId}`

Server-only by default. Backend validates caller, assessment access, attempt limits, and submission state. It calculates the score rather than trusting client-submitted correctness or score.

```js
{
  assessmentId: "exam_acid_01",
  userId: "student_uid",
  startedAt: serverTimestamp(),
  submittedAt: serverTimestamp(),
  score: 8,
  status: "submitted"
}
```

Guest attempts can be added later with server-generated anonymous attempt tokens and abuse controls. Never accept a caller-supplied user ID as proof of identity.

## Users and system

### `users/{uid}`

```js
{
  displayName: "Nguyễn Văn A",
  email: "student@example.com",
  photoURL: null,
  role: "student",
  status: "active",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  lastLoginAt: serverTimestamp()
}
```

The `role` field is profile metadata only. Admin authorization uses Custom Claim `admin: true`, configured owner identity, and the `_system/admin` singleton lock checked by backend middleware.

Server-only collections:
- `_system/admin`: singleton Admin UID lock.
- `activity_logs`: administrative audit events.
- `assessment_questions` and `assessment_attempts`: private assessment data.

## Global conventions

- IDs are stable and independent of display names.
- Use top-level collections linked by IDs.
- Use Firestore server timestamps.
- Curriculum records use `status: "active"`; published content uses `status: "published"`.
- Archive curriculum nodes with dependent content rather than hard-deleting them.
- Admin SDK API routes must enforce authorization because Admin SDK bypasses Firestore Rules.
- Firestore Rules are not query filters. Guest/student queries must include constraints proving every returned document is readable.
- R2 is private. Store object keys only; backend checks publication and visibility before issuing short-lived presigned GET URLs.
- Upload uses a server-issued presigned PUT URL. Backend verifies object metadata before marking a material ready or published.
- Publishing, archiving, and placement synchronization are trusted-backend operations.
