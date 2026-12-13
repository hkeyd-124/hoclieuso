import { isFirebaseConfigured } from "../config/firebase.js";
import {
  registerWithEmail,
  loginWithEmail,
  loginWithGoogle,
  logout,
  observeAuth,
  resendVerificationEmail,
} from "../services/authService.js";

const app = document.querySelector("#app");
const isRegister = location.pathname.endsWith("/register.html");
const params = new URLSearchParams(location.search);
const requestedNext = params.get("next");
const safeNext = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
  ? requestedNext : "/dashboard.html";

const errorMessages = {
  "auth/email-already-in-use": "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.",
  "auth/invalid-email": "Địa chỉ email không hợp lệ.",
  "auth/invalid-credential": "Email hoặc mật khẩu không chính xác.",
  "auth/user-disabled": "Tài khoản này đã bị vô hiệu hóa.",
  "auth/too-many-requests": "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau.",
  "auth/weak-password": "Mật khẩu chưa đủ mạnh. Hãy sử dụng ít nhất 8 ký tự.",
  "auth/popup-closed-by-user": "Bạn đã đóng cửa sổ đăng nhập Google.",
  "auth/popup-blocked": "Trình duyệt đã chặn cửa sổ Google. Hãy cho phép popup rồi thử lại.",
  "auth/operation-not-allowed": "Phương thức đăng nhập này chưa được bật trong Firebase Authentication.",
  "auth/network-request-failed": "Không thể kết nối. Hãy kiểm tra Internet và thử lại.",
};

function messageFor(error) {
  return errorMessages[error?.code] || error?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";
}

function shell(content) {
  app.innerHTML = `
    <main class="auth-shell">
      <a class="auth-brand" href="/" aria-label="Học Liệu Số"><span class="auth-brand-mark">H</span><span>Học Liệu<span class="brand-accent">Số</span></span></a>
      <section class="auth-card">
        <a class="auth-back" href="/">← Trang chủ</a>
        ${content}
      </section>
      <p class="auth-footer">© ${new Date().getFullYear()} Học Liệu Số · Không gian học tập trực tuyến</p>
    </main>`;
}

function showConfigError() {
  shell(`<div class="auth-heading"><span class="auth-kicker">CẤU HÌNH BAN ĐẦU</span><h1>Chưa kết nối Firebase</h1><p>Website cần Firebase Web App config trước khi có thể đăng nhập.</p></div>
    <div class="auth-alert error">Hãy mở <code>public/assets/js/config/firebase.js</code> và thay 3 giá trị YOUR_ bằng thông tin Firebase Web App trong Firebase Console → Project settings → General → Your apps.</div>
    <a class="auth-button primary" href="/">Về trang chủ</a>`);
}

function showVerification(user) {
  shell(`<div class="auth-icon">✉</div><div class="auth-heading"><span class="auth-kicker">XÁC MINH EMAIL</span><h1>Kiểm tra hộp thư của bạn</h1><p>Chúng tôi đã gửi liên kết xác minh đến <strong>${escapeHtml(user.email || "")}</strong>. Hãy mở email và nhấn vào liên kết trước khi sử dụng các khu vực học tập.</p></div>
    <div id="auth-message" class="auth-alert" role="status" aria-live="polite">Sau khi xác minh, nhấn nút bên dưới để kiểm tra lại.</div>
    <button class="auth-button primary" id="check-verified">Tôi đã xác minh email</button>
    <button class="auth-button secondary" id="resend-verification">Gửi lại email xác minh</button>
    <button class="auth-text-button" id="switch-account">Đăng xuất / đổi tài khoản</button>`);
  document.querySelector("#check-verified").addEventListener("click", async () => {
    const button = document.querySelector("#check-verified");
    button.disabled = true;
    try {
      const { reload } = await import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js");
      await reload(user);
      if (user.emailVerified) location.replace(safeNext);
      else setMessage("auth-message", "Email chưa được xác minh. Hãy kiểm tra hộp thư, kể cả mục Spam.", "error");
    } catch (error) { setMessage("auth-message", messageFor(error), "error"); }
    finally { button.disabled = false; }
  });
  document.querySelector("#resend-verification").addEventListener("click", async (event) => {
    event.currentTarget.disabled = true;
    try {
      const sent = await resendVerificationEmail();
      setMessage("auth-message", sent ? "Đã gửi lại email xác minh." : "Email của bạn đã được xác minh. Bạn có thể tiếp tục.", "success");
    } catch (error) { setMessage("auth-message", messageFor(error), "error"); }
    finally { event.currentTarget.disabled = false; }
  });
  document.querySelector("#switch-account").addEventListener("click", () => logout());
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function setMessage(id, message, type = "") {
  const element = document.getElementById(id);
  if (!element) return;
  element.textContent = message;
  element.className = `auth-alert ${type}`;
}

function showForm() {
  const title = isRegister ? "Tạo tài khoản học tập" : "Chào mừng bạn trở lại";
  const description = isRegister
    ? "Đăng ký để bắt đầu sử dụng thư viện học liệu."
    : "Đăng nhập để tiếp tục hành trình học tập của bạn.";
  shell(`
    <div class="auth-heading"><span class="auth-kicker">HỌC LIỆU SỐ</span><h1>${title}</h1><p>${description}</p></div>
    <div id="auth-message" class="auth-alert" role="status" aria-live="polite" hidden></div>
    <form id="auth-form" class="auth-form" novalidate>
      ${isRegister ? `<label for="display-name">Họ và tên</label><input id="display-name" name="name" type="text" autocomplete="name" maxlength="80" placeholder="Nguyễn Văn An" required />` : ""}
      <label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" placeholder="ban@example.com" required />
      <label for="password">Mật khẩu</label><div class="password-wrap"><input id="password" name="password" type="password" autocomplete="${isRegister ? "new-password" : "current-password"}" minlength="8" placeholder="Ít nhất 8 ký tự" required /><button type="button" class="password-toggle" aria-label="Hiện mật khẩu">Hiện</button></div>
      ${isRegister ? `<p class="auth-hint">Mật khẩu nên có ít nhất 8 ký tự.</p>` : `<div class="auth-form-meta"><span></span><a href="#" id="forgot-password">Quên mật khẩu?</a></div>`}
      <button class="auth-button primary" type="submit" id="submit-button">${isRegister ? "Tạo tài khoản" : "Đăng nhập"}</button>
    </form>
    <div class="auth-divider"><span>HOẶC</span></div>
    <button class="auth-button google" id="google-button" type="button"><span class="google-g">G</span> Tiếp tục với Google</button>
    <p class="auth-switch">${isRegister ? "Đã có tài khoản?" : "Chưa có tài khoản?"} <a href="${isRegister ? "/login.html" : "/register.html"}">${isRegister ? "Đăng nhập" : "Đăng ký ngay"}</a></p>
    <p class="auth-terms">Bằng việc tiếp tục, bạn đồng ý sử dụng Học Liệu Số theo các quy định của nền tảng.</p>`);

  const form = document.querySelector("#auth-form");
  const submit = document.querySelector("#submit-button");
  const google = document.querySelector("#google-button");
  const password = document.querySelector("#password");
  document.querySelector(".password-toggle").addEventListener("click", (event) => {
    const visible = password.type === "text";
    password.type = visible ? "password" : "text";
    event.currentTarget.textContent = visible ? "Hiện" : "Ẩn";
    event.currentTarget.setAttribute("aria-label", visible ? "Hiện mật khẩu" : "Ẩn mật khẩu");
  });

  async function run(button, action) {
    button.disabled = true;
    const original = button.textContent;
    button.textContent = "Đang xử lý…";
    try { await action(); }
    catch (error) { setMessage("auth-message", messageFor(error), "error"); }
    finally { button.disabled = false; button.textContent = original; }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    run(submit, async () => {
      if (isRegister) {
        const name = String(data.get("name") || "").trim();
        if (!name) throw new Error("Vui lòng nhập họ và tên.");
        await registerWithEmail({ name, email: data.get("email"), password: data.get("password") });
      } else {
        const user = await loginWithEmail({ email: data.get("email"), password: data.get("password") });
        if (!user.emailVerified) return;
        location.replace(safeNext);
      }
    });
  });

  google.addEventListener("click", () => run(google, async () => {
    const user = await loginWithGoogle();
    if (user.emailVerified) location.replace(safeNext);
  }));

  const forgot = document.querySelector("#forgot-password");
  if (forgot) forgot.addEventListener("click", async (event) => {
    event.preventDefault();
    const email = document.querySelector("#email").value.trim();
    if (!email) return setMessage("auth-message", "Nhập email trước, sau đó chọn Quên mật khẩu.", "error");
    try {
      const { sendPasswordResetEmail } = await import("https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js");
      const { auth } = await import("../config/firebase.js");
      await sendPasswordResetEmail(auth, email);
      setMessage("auth-message", "Nếu email tồn tại, Firebase đã gửi hướng dẫn đặt lại mật khẩu.", "success");
    } catch (error) { setMessage("auth-message", messageFor(error), "error"); }
  });
}

export function initAuthPage() {
  if (!isFirebaseConfigured) return showConfigError();
  showForm();
  observeAuth((user) => {
    if (!user) return;
    if (user.emailVerified) location.replace(safeNext);
    else showVerification(user);
  });
}
