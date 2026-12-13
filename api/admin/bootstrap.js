import { timingSafeEqual } from "node:crypto";
import { getAuth, getFirestore, FieldValue } from "../../src/infrastructure/firebase/admin.js";
import { isConfiguredAdminIdentity } from "../../src/core/permissions/adminPolicy.js";
import { getBearerToken } from "../_lib/middleware/requireAuth.js";

function send(res, status, payload) {
  return res.status(status).json(payload);
}

function safeSecretEquals(received, expected) {
  if (typeof received !== "string" || typeof expected !== "string") return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Chỉ hỗ trợ POST." } });
  }

  const expectedSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
  const adminUid = process.env.ADMIN_UID;
  const adminEmail = process.env.ADMIN_EMAIL;
  const suppliedSecret = req.headers["x-admin-bootstrap-secret"];

  if (!expectedSecret || !adminUid || !adminEmail) {
    return send(res, 503, { ok: false, error: { code: "ADMIN_BOOTSTRAP_NOT_CONFIGURED", message: "Chưa cấu hình đầy đủ thông tin khởi tạo Admin trên máy chủ." } });
  }

  if (!safeSecretEquals(suppliedSecret, expectedSecret)) {
    return send(res, 403, { ok: false, error: { code: "BOOTSTRAP_SECRET_INVALID", message: "Thông tin xác thực khởi tạo không hợp lệ." } });
  }

  const bearerToken = getBearerToken(req);
  if (!bearerToken) {
    return send(res, 401, { ok: false, error: { code: "AUTH_REQUIRED", message: "Cần đăng nhập bằng tài khoản Admin đã cấu hình." } });
  }

  let decodedToken;
  try {
    decodedToken = await getAuth().verifyIdToken(bearerToken, true);
  } catch {
    return send(res, 401, { ok: false, error: { code: "INVALID_SESSION", message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." } });
  }

  if (decodedToken.email_verified !== true) {
    return send(res, 403, { ok: false, error: { code: "EMAIL_NOT_VERIFIED", message: "Email của tài khoản Admin phải được xác minh trước." } });
  }

  if (!isConfiguredAdminIdentity(
    { uid: decodedToken.uid, email: decodedToken.email },
    { adminUid, adminEmail },
  )) {
    return send(res, 403, { ok: false, error: { code: "NOT_CONFIGURED_ADMIN", message: "Tài khoản này không khớp UID và email Admin đã cấu hình." } });
  }

  try {
    const auth = getAuth();
    const userRecord = await auth.getUser(adminUid);
    if (userRecord.disabled) {
      return send(res, 403, { ok: false, error: { code: "ADMIN_ACCOUNT_DISABLED", message: "Tài khoản Admin đang bị vô hiệu hóa." } });
    }

    // The singleton document prevents this bootstrap flow from assigning
    // the admin claim to a second UID, including concurrent requests.
    const db = getFirestore();
    const lockRef = db.collection("_system").doc("admin");
    const reservation = await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(lockRef);
      if (snapshot.exists && snapshot.data()?.uid !== adminUid) return false;
      if (!snapshot.exists) {
        transaction.create(lockRef, {
          uid: adminUid,
          email: adminEmail.trim().toLowerCase(),
          createdAt: FieldValue.serverTimestamp(),
        });
      }
      return true;
    });

    if (!reservation) {
      return send(res, 409, { ok: false, error: { code: "ADMIN_ALREADY_ASSIGNED", message: "Hệ thống đã có một tài khoản Admin khác. Không thể cấp thêm quyền." } });
    }

    const currentClaims = userRecord.customClaims || {};
    if (currentClaims.admin === true) {
      return send(res, 200, { ok: true, data: { uid: adminUid, admin: true, alreadyConfigured: true } });
    }

    await auth.setCustomUserClaims(adminUid, { ...currentClaims, admin: true });
    await auth.revokeRefreshTokens(adminUid);

    return send(res, 200, {
      ok: true,
      data: {
        uid: adminUid,
        admin: true,
        message: "Đã cấp quyền Admin. Đăng xuất và đăng nhập lại để nhận Custom Claims mới.",
      },
    });
  } catch (error) {
    console.error("Admin bootstrap failed:", error);
    return send(res, 500, { ok: false, error: { code: "ADMIN_BOOTSTRAP_FAILED", message: "Không thể hoàn tất khởi tạo Admin. Vui lòng kiểm tra cấu hình Firebase Admin và thử lại." } });
  }
}
