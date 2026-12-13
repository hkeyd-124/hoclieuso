import {
  hasAdminClaim,
  isConfiguredAdminIdentity,
} from "../../../src/core/permissions/adminPolicy.js";
import { getFirestore } from "../../../src/infrastructure/firebase/admin.js";
import { requireAuth } from "./requireAuth.js";

export async function requireAdmin(req) {
  const decodedToken = await requireAuth(req);
  const adminIdentityMatches = isConfiguredAdminIdentity(
    { uid: decodedToken.uid, email: decodedToken.email },
    {
      adminUid: process.env.ADMIN_UID,
      adminEmail: process.env.ADMIN_EMAIL,
    },
  );

  if (
    !hasAdminClaim(decodedToken) ||
    decodedToken.email_verified !== true ||
    !adminIdentityMatches
  ) {
    const error = new Error("Bạn không có quyền thực hiện thao tác quản trị.");
    error.statusCode = 403;
    error.code = "ADMIN_REQUIRED";
    throw error;
  }

  const lockSnapshot = await getFirestore()
    .collection("_system")
    .doc("admin")
    .get();

  if (!lockSnapshot.exists || lockSnapshot.data()?.uid !== decodedToken.uid) {
    const error = new Error("Tài khoản chưa được đăng ký là Admin duy nhất của hệ thống.");
    error.statusCode = 403;
    error.code = "ADMIN_NOT_BOOTSTRAPPED";
    throw error;
  }

  return decodedToken;
}
