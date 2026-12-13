import { getAuth } from "../../../src/infrastructure/firebase/admin.js";

export function getBearerToken(req) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function requireAuth(req) {
  const token = getBearerToken(req);
  if (!token) {
    const error = new Error("Bạn cần đăng nhập để tiếp tục.");
    error.statusCode = 401;
    error.code = "AUTH_REQUIRED";
    throw error;
  }

  try {
    return await getAuth().verifyIdToken(token, true);
  } catch {
    const error = new Error("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
    error.statusCode = 401;
    error.code = "INVALID_SESSION";
    throw error;
  }
}
