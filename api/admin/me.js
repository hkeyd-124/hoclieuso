import { requireAdmin } from "../_lib/middleware/requireAdmin.js";

function send(res, status, payload) {
  return res.status(status).json(payload);
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, { ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Chỉ hỗ trợ GET." } });
  }

  try {
    const user = await requireAdmin(req);
    return send(res, 200, {
      ok: true,
      data: {
        uid: user.uid,
        email: user.email || null,
        admin: true,
      },
    });
  } catch (error) {
    return send(res, error.statusCode || 500, {
      ok: false,
      error: {
        code: error.code || "INTERNAL_ERROR",
        message: error.message || "Đã xảy ra lỗi máy chủ.",
      },
    });
  }
}
