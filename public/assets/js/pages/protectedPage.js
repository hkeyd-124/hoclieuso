import { isFirebaseConfigured } from "../config/firebase.js";
import { observeAuth, logout, getCurrentIdToken } from "../services/authService.js";

const app = document.querySelector("#app");
const isAdminPage = location.pathname.startsWith("/admin/");
const pageTitle = isAdminPage ? "Khu vực quản trị" : "Không gian học tập";
let authListenerStarted = false;

function renderMessage(title, message, showHome = true) {
  app.innerHTML = `<main class="auth-shell"><a class="auth-brand" href="/"><span class="auth-brand-mark">H</span><span>Học Liệu<span class="brand-accent">Số</span></span></a><section class="auth-card protected-card"><div class="auth-icon">✦</div><div class="auth-heading"><span class="auth-kicker">HỌC LIỆU SỐ</span><h1>${title}</h1><p>${message}</p></div>${showHome ? '<a class="auth-button primary" href="/">Về trang chủ</a>' : ""}</section></main>`;
}

export function initProtectedPage() {
  if (!isFirebaseConfigured) {
    renderMessage("Chưa cấu hình Firebase", "Hãy hoàn tất cấu hình Firebase Web App trước khi truy cập khu vực này.");
    return;
  }
  if (authListenerStarted) return;
  authListenerStarted = true;
  renderMessage("Đang kiểm tra phiên đăng nhập…", "Vui lòng chờ trong giây lát.", false);
  observeAuth(async (user) => {
    if (!user) {
      const next = encodeURIComponent(location.pathname + location.search);
      location.replace(`/login.html?next=${next}`);
      return;
    }
    if (!user.emailVerified) {
      location.replace(`/login.html?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (isAdminPage) {
      try {
        const token = await getCurrentIdToken(true);
        const response = await fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) {
          renderMessage("Không có quyền truy cập", "Tài khoản hiện tại chưa được xác nhận là Admin. Nếu đây là tài khoản chủ sở hữu, hãy hoàn tất quy trình Bootstrap sau khi đăng nhập.", true);
          return;
        }
      } catch {
        renderMessage("Không thể xác minh quyền", "Không kết nối được máy chủ để kiểm tra quyền Admin. Vui lòng thử lại.", true);
        return;
      }
    }
    const name = user.displayName || user.email || "bạn";
    app.innerHTML = `<main class="auth-shell"><a class="auth-brand" href="/"><span class="auth-brand-mark">H</span><span>Học Liệu<span class="brand-accent">Số</span></span></a><section class="auth-card protected-card"><div class="auth-icon">✓</div><div class="auth-heading"><span class="auth-kicker">${isAdminPage ? "ADMIN" : "TÀI KHOẢN CỦA BẠN"}</span><h1>Xin chào, ${escapeHtml(name)}</h1><p>${isAdminPage ? "Đã xác minh quyền Admin thành công." : "Bạn đã đăng nhập và email đã được xác minh thành công."}</p></div><div class="auth-alert success">Xác thực tài khoản thành công. Các chức năng thư viện sẽ được triển khai ở những giai đoạn tiếp theo.</div><a class="auth-button primary" href="/">Về trang chủ</a><button class="auth-button secondary" id="logout-button">Đăng xuất</button></section></main>`;
    document.querySelector("#logout-button").addEventListener("click", () => logout().then(() => location.replace("/")));
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
