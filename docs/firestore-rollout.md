# Firestore rollout and deployment

## Before deployment

1. Confirm the target Firebase project is the intended production project.
2. Confirm Firebase Admin environment variables are configured in Vercel. Never copy service-account keys into this repository.
3. Confirm the owner Admin has completed bootstrap and `GET /api/admin/me` returns `admin: true`.
4. Review [firestore-schema.md](./firestore-schema.md).
5. Back up/export important production Firestore data before changing active Rules.

## Deploy Rules and indexes

The repository contains `firebase.json`, `firestore.rules`, and `firestore.indexes.json`. From a trusted environment with Firebase CLI authenticated to the intended project:

```bash
firebase use <firebase-project-id>
firebase deploy --only firestore:rules,firestore:indexes
```

Do not deploy against an unspecified Firebase project. Verify the selected project before running the command.

The npm script `npm run deploy:rules` invokes the same deployment target, but Firebase CLI project selection must still be configured correctly.

## Compatibility and security notes

- Deploying these Rules replaces the current Firestore Rules. Compare with Firebase Console first; do not overwrite production Rules without review.
- This change does not create collections or sample documents. Firestore creates collections when the first document is written.
- Admin SDK bypasses Firestore Rules. Every Vercel API route using Admin SDK must independently authenticate and authorize requests.
- Guest queries must constrain results to published public documents. Student queries must constrain results to published documents in the visibility classes they may read. Rules are not query filters.
- `content_placements` access relies on denormalized `contentStatus` and `visibility`. Backend must synchronize these fields with the parent whenever publication or visibility changes.
- `assessment_questions` and `assessment_attempts` are deliberately inaccessible from browser SDK. Implement trusted backend endpoints before online assessment UI.
- R2 access is not granted by Firestore Rules. Backend checks publication and visibility before issuing short-lived presigned URLs.

## Safe rollout sequence

1. Merge the pull request after review.
2. Inspect and record/export the current Firebase Console Rules.
3. Confirm the target Firebase project, then deploy Rules/indexes.
4. Test signed-out guest, verified student, non-admin signed-in account, and Admin.
5. Verify guests cannot read member-only/unpublished materials and cannot write directly.
6. Verify answer keys and attempts cannot be read directly.
7. Only then build CRUD APIs and the UI that write these documents.

## Not included in this rollout

- Creating Firestore documents or collections.
- Admin CRUD APIs or Admin UI.
- R2 upload, viewing, or download APIs.
- Online assessment APIs or UI.
- Changes to Firebase Authentication or Admin bootstrap.
