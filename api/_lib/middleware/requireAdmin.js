import { hasAdminClaim } from "../../../src/core/permissions/adminPolicy.js";
import { requireAuth } from "./requireAuth.js";

export async function requireAdmin(req) {
  const decodedToken = await requireAuth(req);

  if (!hasAdminClaim(decodedToken)) {
    const error = new Error("Bạn không có quyền thực hiện thao tác quản trị.");
    error.statusCode = 403;
    error.code = "ADMIN_REQUIRED";
    throw error;
  }

  return decodedToken;
}
