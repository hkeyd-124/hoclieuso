// Chuẩn hóa response JSON và mã lỗi — TODO

export function ok(data, status = 200) {
  return { status, body: { ok: true, data } };
}

export function fail(code, message, status = 400) {
  return { status, body: { ok: false, error: { code, message } } };
}
