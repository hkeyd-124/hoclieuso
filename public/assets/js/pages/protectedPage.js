import { isFirebaseConfigured } from "../config/firebase.js";
import { observeAuth, logout, getCurrentIdToken } from "../services/authService.js";
import { renderAdminCategories, renderAdminMaterials } from "../adminPanel.js";

const app = document.querySelector("#app");
const path = location.pathname.replace(/\/+$/, "") || "/";
const isAdminPage = path === "/admin" || path.startsWith("/admin/");
const isPublicPage = path === "/library" || path === "/viewer";
const pageKey = path.replace(/\.html$/, "").split("/").filter(Boolean).at(-1) || "dashboard";
let authListenerStarted = false;

const icon = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z"/></svg>',
  library: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 5v16M8 6h8M8 10h8"/></svg>',
  folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/></svg>',
  file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h5M8 14h8M8 17h8"/></svg>',
  users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3.5 4.8"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4L5.5 15a8 8 0 0 1 0-1.9L4.1 12l1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 1.9Z"/></svg>',
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function brand() {
  return '<a class="workspace-brand" href="/" aria-label="Học Liệu Số"><span class="workspace-brand-mark">H</span><span>Học Liệu<span>Số</span></span></a>';
}

function studentNav(active) {
  const items = [
    ["dashboard", "/dashboard", "Tổng quan", icon.home],
    ["library", "/library", "Thư viện học liệu", icon.library],
  ];
  return items.map(([key, href, label, svg]) =>
    '<a class="workspace-nav-link ' + (active === key ? "is-active" : "") + '" href="' + href + '">' + svg + '<span>' + label + '</span></a>'
  ).join("");
}

function adminNav(active) {
  const items = [
    ["index", "/admin", "Tổng quan", icon.home],
    ["categories", "/admin/categories", "Cấu trúc học tập", icon.folder],
    ["materials", "/admin/materials", "Quản lý học liệu", icon.file],
    ["users", "/admin/users", "Người dùng", icon.users],
  ];
  return items.map(([key, href, label, svg]) =>
    '<a class="workspace-nav-link ' + (active === key ? "is-active" : "") + '" href="' + href + '">' + svg + '<span>' + label + '</span></a>'
  ).join("");
}

function shell({ admin = false, active = "dashboard", title, subtitle, user, content, guest = false }) {
  const displayName = escapeHtml(user?.displayName || user?.email || (guest ? "Khách" : "Học sinh"));
  const initials = escapeHtml((user?.displayName || user?.email || "HS").trim().slice(0, 1).toUpperCase());
  app.innerHTML = `
    <div class="workspace ${admin ? "workspace-admin" : "workspace-student"}">
      <aside class="workspace-sidebar" id="workspace-sidebar">
        <div class="workspace-sidebar-top">${brand()}<button class="sidebar-close" id="sidebar-close" aria-label="Đóng menu">×</button></div>
        <div class="workspace-side-label">${admin ? "QUẢN TRỊ HỆ THỐNG" : "KHÔNG GIAN HỌC TẬP"}</div>
        <nav class="workspace-nav" aria-label="Điều hướng">${admin ? adminNav(active) : studentNav(active)}</nav>
        <div class="workspace-sidebar-bottom">
          <div class="sidebar-help"><span class="help-symbol">?</span><div><b>Cần hỗ trợ?</b><small>Liên hệ giáo viên quản trị</small></div></div>
          <button class="workspace-logout" id="logout-button">${icon.settings}<span>${guest ? "Đăng nhập tài khoản" : "Đăng xuất"}</span></button>
        </div>
      </aside>
      <button class="workspace-scrim" id="workspace-scrim" aria-label="Đóng menu"></button>
      <section class="workspace-main">
        <header class="workspace-topbar">
          <button class="sidebar-open" id="sidebar-open" aria-label="Mở menu">☰</button>
          <div class="topbar-crumb">${admin ? "Quản trị" : "Học tập"} <span>/</span> <b>${escapeHtml(title)}</b></div>
          <div class="topbar-user"><span class="topbar-avatar">${initials}</span><span class="topbar-user-name">${displayName}</span><span class="topbar-role">${admin ? "ADMIN" : guest ? "GUEST" : "HỌC SINH"}</span></div>
        </header>
        <main class="workspace-content">
          <div class="page-heading"><div><div class="page-eyebrow">${admin ? "BẢNG ĐIỀU KHIỂN ADMIN" : "HỌC LIỆU SỐ"}</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(subtitle)}</p></div>${admin ? '<span class="admin-status"><i></i> Quyền quản trị đã xác minh</span>' : ""}</div>
          ${content}
        </main>
        <footer class="workspace-footer">© ${new Date().getFullYear()} Học Liệu Số <span>Học tập chủ động · Chia sẻ tri thức</span></footer>
      </section>
    </div>`;

  const sidebar = document.querySelector("#workspace-sidebar");
  const close = () => { sidebar.classList.remove("is-open"); document.querySelector("#workspace-scrim").classList.remove("is-visible"); };
  document.querySelector("#sidebar-open")?.addEventListener("click", () => {
    sidebar.classList.add("is-open"); document.querySelector("#workspace-scrim").classList.add("is-visible");
  });
  document.querySelector("#sidebar-close")?.addEventListener("click", close);
  document.querySelector("#workspace-scrim")?.addEventListener("click", close);
  document.querySelector("#logout-button")?.addEventListener("click", async () => {
    if (guest) { location.href = "/login"; return; }
    try { await logout(); location.replace("/"); } catch { alert("Không thể đăng xuất. Vui lòng thử lại."); }
  });
}

function studentDashboard(user) {
  shell({
    active: "dashboard", title: "Tổng quan học tập",
    subtitle: "Chào mừng bạn quay lại. Cùng khám phá những học liệu mới nhé!",
    user,
    content: `
      <section class="welcome-banner">
        <div><span class="banner-kicker">MỖI NGÀY MỘT ĐIỀU MỚI</span><h2>Tri thức bắt đầu từ<br><em>một cú nhấp chuột.</em></h2><p>Chọn lớp học và môn học để tìm tài liệu phù hợp với chương trình của bạn.</p><a class="workspace-primary-button" href="/library">Khám phá thư viện <span>→</span></a></div>
        <div class="banner-art" aria-hidden="true"><div class="art-orbit"></div><div class="art-book">✦<b>HỌC</b><small>LIỆU SỐ</small></div><span class="art-float art-float-one">PDF</span><span class="art-float art-float-two">▶</span></div>
      </section>
      <section class="workspace-section">
        <div class="section-title-row"><div><h2>Khám phá theo chương trình</h2><p>Đi theo cấu trúc học tập để tìm đúng nội dung.</p></div><a class="text-link" href="/library">Xem thư viện <span>→</span></a></div>
        <div class="learning-path">
          <div class="path-step"><span class="path-number">01</span><span class="path-icon path-blue">⌂</span><b>Cấp học & lớp</b><small>Chọn đúng cấp học và khối lớp</small></div><span class="path-arrow">→</span>
          <div class="path-step"><span class="path-number">02</span><span class="path-icon path-green">▤</span><b>Môn học</b><small>Khám phá các môn học</small></div><span class="path-arrow">→</span>
          <div class="path-step"><span class="path-number">03</span><span class="path-icon path-orange">▦</span><b>Chương & bài</b><small>Đi sâu vào từng nội dung</small></div>
        </div>
      </section>
      <section class="workspace-section">
        <div class="section-title-row"><div><h2>Học liệu dành cho bạn</h2><p>Tài liệu, hình ảnh, video và đề kiểm tra được sắp xếp tập trung.</p></div></div>
        <div class="workspace-empty"><span class="empty-icon">▧</span><h3>Thư viện đang được hoàn thiện</h3><p>Khi học liệu được giáo viên xuất bản, nội dung sẽ xuất hiện tại đây.</p><a class="text-link" href="/library">Mở thư viện học liệu →</a></div>
      </section>`
  });
}

function libraryPage(user) {
  shell({
    active: "library", title: "Thư viện học liệu",
    subtitle: "Tìm kiếm và khám phá học liệu theo cấp học, lớp, môn và chương.",
    user, guest: !user,
    content: `
      <section class="library-search-panel">
        <label class="search-box"><span>⌕</span><input id="library-search" type="search" placeholder="Tìm tên tài liệu, môn học, từ khóa..." /><kbd>⌘ K</kbd></label>
        <div class="library-filters">
          <label><span>Cấp học</span><select><option value="">Tất cả cấp học</option><option>Tiểu học</option><option>THCS</option><option>THPT</option></select></label>
          <label><span>Lớp</span><select><option value="">Tất cả lớp</option></select></label>
          <label><span>Môn học</span><select><option value="">Tất cả môn</option></select></label>
          <label><span>Loại học liệu</span><select><option value="">Tất cả loại</option><option>Tài liệu</option><option>Hình ảnh</option><option>Video</option><option>Đề kiểm tra</option></select></label>
        </div>
      </section>
      <section class="workspace-section library-results">
        <div class="section-title-row"><div><h2>Tất cả học liệu</h2><p>Nội dung công khai có thể xem mà không cần đăng nhập.</p></div><span class="result-count">Đang kết nối dữ liệu</span></div>
        <div class="workspace-empty"><span class="empty-icon">⌕</span><h3>Chưa có học liệu được xuất bản</h3><p>Học liệu sẽ xuất hiện ở đây sau khi giáo viên thêm vị trí hiển thị và xuất bản.</p>${user ? "" : '<a class="text-link" href="/login">Đăng nhập để có thêm quyền truy cập →</a>'}</div>
      </section>`
  });
}

function viewerPage(user) {
  shell({
    active: "library", title: "Xem học liệu",
    subtitle: "Không gian xem tài liệu trực tuyến.",
    user, guest: !user,
    content: `<section class="viewer-placeholder"><div class="viewer-toolbar"><span>CHẾ ĐỘ XEM TRỰC TUYẾN</span><span>PDF · HÌNH ẢNH · VIDEO</span></div><div class="workspace-empty"><span class="empty-icon">▤</span><h3>Chưa chọn học liệu</h3><p>Mở một tài liệu từ thư viện để xem nội dung tại đây. Đường dẫn xem sẽ được cấp sau khi máy chủ kiểm tra quyền truy cập.</p><a class="workspace-primary-button" href="/library">Quay lại thư viện</a></div></section>`
  });
}

function adminDashboard(user) {
  shell({
    admin: true, active: "index", title: "Tổng quan hệ thống",
    subtitle: "Quản lý cấu trúc học tập, học liệu và tài khoản trên một nơi.",
    user,
    content: `
      <section class="admin-welcome"><div><span class="banner-kicker">KHÔNG GIAN QUẢN TRỊ</span><h2>Chào mừng trở lại,<br><em>Giáo viên quản trị.</em></h2><p>Từ đây, bạn có thể xây dựng thư viện học liệu theo cấu trúc chương trình học.</p></div><div class="admin-welcome-mark">H<span>+</span></div></section>
      <section class="admin-stat-grid">
        <article class="admin-stat-card"><span class="stat-icon stat-violet">${icon.folder}</span><span class="stat-label">CẤU TRÚC HỌC TẬP</span><strong>—</strong><small>Chưa kết nối dữ liệu</small></article>
        <article class="admin-stat-card"><span class="stat-icon stat-blue">${icon.file}</span><span class="stat-label">HỌC LIỆU</span><strong>—</strong><small>Chưa kết nối dữ liệu</small></article>
        <article class="admin-stat-card"><span class="stat-icon stat-green">${icon.users}</span><span class="stat-label">NGƯỜI DÙNG</span><strong>—</strong><small>Chưa kết nối dữ liệu</small></article>
        <article class="admin-stat-card"><span class="stat-icon stat-orange">↗</span><span class="stat-label">LƯỢT TRUY CẬP</span><strong>—</strong><small>Chưa kết nối dữ liệu</small></article>
      </section>
      <section class="workspace-section"><div class="section-title-row"><div><h2>Bắt đầu xây dựng thư viện</h2><p>Thực hiện theo thứ tự để tạo nền tảng nội dung.</p></div></div>
        <div class="admin-quick-grid">
          <a class="admin-quick-card" href="/admin/categories"><span class="quick-icon quick-violet">${icon.folder}</span><b>1. Tạo cấu trúc học tập</b><p>Cấp học, lớp, môn, chương và bài học tùy chọn.</p><span class="quick-action">Quản lý danh mục →</span></a>
          <a class="admin-quick-card" href="/admin/materials"><span class="quick-icon quick-blue">${icon.file}</span><b>2. Thêm học liệu</b><p>Quản lý tài liệu, ảnh, video và đề kiểm tra.</p><span class="quick-action">Quản lý học liệu →</span></a>
          <a class="admin-quick-card" href="/admin/users"><span class="quick-icon quick-green">${icon.users}</span><b>3. Theo dõi người dùng</b><p>Xem danh sách tài khoản và trạng thái truy cập.</p><span class="quick-action">Quản lý người dùng →</span></a>
        </div>
      </section>`
  });
}

function adminCategories(user) {
  shell({ admin: true, active: "categories", title: "Cấu trúc học tập", subtitle: "Xây dựng cây phân loại từ cấp học đến bài học.", user,
    content: `
      <div class="admin-toolbar"><div><span class="toolbar-hint">CẤU TRÚC ĐỀ XUẤT</span><p>Cấp học → Lớp → Môn → Chương → Bài học (tùy chọn)</p></div><button class="workspace-primary-button" disabled title="Sẽ kích hoạt khi API danh mục hoàn thành">＋ Thêm cấp học</button></div>
      <section class="hierarchy-board">
        <div class="hierarchy-column"><div class="hierarchy-head"><span>01</span><b>Cấp học</b><small>education_levels</small></div><div class="hierarchy-empty">Chưa có cấp học</div></div>
        <div class="hierarchy-column"><div class="hierarchy-head"><span>02</span><b>Lớp</b><small>grades</small></div><div class="hierarchy-empty">Chọn cấp học trước</div></div>
        <div class="hierarchy-column"><div class="hierarchy-head"><span>03</span><b>Môn học</b><small>subjects</small></div><div class="hierarchy-empty">Chọn lớp trước</div></div>
        <div class="hierarchy-column"><div class="hierarchy-head"><span>04</span><b>Chương</b><small>chapters</small></div><div class="hierarchy-empty">Chọn môn học trước</div></div>
        <div class="hierarchy-column"><div class="hierarchy-head"><span>05</span><b>Bài học</b><small>lessons · tùy chọn</small></div><div class="hierarchy-empty">Có thể bỏ qua bài học</div></div>
      </section>
      <div class="admin-note"><b>Nguyên tắc dữ liệu:</b> Không xóa cứng danh mục đã có học liệu liên kết. Hãy chuyển trạng thái sang ngừng hoạt động để bảo toàn lịch sử và liên kết.</div>`
  });
}

function adminMaterials(user) {
  shell({ admin: true, active: "materials", title: "Quản lý học liệu", subtitle: "Tạo, sắp xếp, xuất bản và quản lý các nội dung trong thư viện.", user,
    content: `
      <div class="admin-toolbar"><div><span class="toolbar-hint">KHO NỘI DUNG</span><p>Một học liệu có thể hiển thị ở nhiều vị trí mà không cần tải lên nhiều lần.</p></div><button class="workspace-primary-button" disabled title="Sẽ kích hoạt khi API upload R2 hoàn thành">＋ Thêm học liệu</button></div>
      <div class="material-type-grid">
        <div class="material-type"><span class="type-symbol type-pdf">PDF</span><b>Tài liệu</b><small>PDF, DOCX, PPTX</small></div>
        <div class="material-type"><span class="type-symbol type-image">▧</span><b>Hình ảnh</b><small>JPG, PNG, WEBP</small></div>
        <div class="material-type"><span class="type-symbol type-video">▶</span><b>Video</b><small>MP4 và định dạng hỗ trợ</small></div>
        <div class="material-type"><span class="type-symbol type-exam">✓</span><b>Đề kiểm tra</b><small>File tải về hoặc thi trực tuyến</small></div>
      </div>
      <section class="admin-table-card"><div class="table-card-head"><div><h2>Danh sách học liệu</h2><p>Quản lý nội dung và vị trí hiển thị.</p></div><span class="result-count">Chưa kết nối</span></div><div class="table-empty"><span class="empty-icon">▤</span><b>Chưa có dữ liệu học liệu</b><p>Danh sách sẽ hiển thị sau khi hoàn thành API quản lý và upload R2.</p></div></section>
      <div class="admin-note"><b>Quy tắc lưu trữ:</b> File thực tế nằm trong R2 private. Firestore chỉ lưu metadata và storageKey; không lưu URL công khai hoặc presigned URL lâu dài.</div>`
  });
}

function adminUsers(user) {
  shell({ admin: true, active: "users", title: "Người dùng", subtitle: "Theo dõi tài khoản học sinh và trạng thái truy cập.", user,
    content: `
      <section class="admin-table-card"><div class="table-card-head"><div><h2>Tài khoản đã đăng ký</h2><p>Quyền Admin được cấp riêng bằng Custom Claims phía máy chủ.</p></div><span class="result-count">Chưa kết nối</span></div>
      <div class="table-empty"><span class="empty-icon">${icon.users}</span><b>Chưa kết nối danh sách tài khoản</b><p>Trang này sẽ hiển thị tên, email, ngày đăng ký và trạng thái tài khoản khi API quản trị người dùng hoàn thành.</p></div></section>
      <div class="admin-note"><b>Bảo mật:</b> Không có chức năng nâng quyền Admin từ giao diện. Học sinh không thể tự thay đổi quyền của mình.</div>`
  });
}

function renderMessage(title, message, showHome = true) {
  app.innerHTML = `<main class="auth-shell"><section class="auth-card protected-card"><div class="auth-icon">✦</div><div class="auth-heading"><span class="auth-kicker">HỌC LIỆU SỐ</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p></div>${showHome ? '<a class="auth-button primary" href="/">Về trang chủ</a>' : ""}</section></main>`;
}

export function initProtectedPage() {
  if (isPublicPage) {
    if (pageKey === "viewer") { viewerPage(null); return; }
    libraryPage(null);
    if (isFirebaseConfigured) observeAuth((user) => { if (user) libraryPage(user); });
    return;
  }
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
      location.replace(`/login?next=${next}`);
      return;
    }
    if (!user.emailVerified) {
      location.replace(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (isAdminPage) {
      try {
        const token = await getCurrentIdToken(true);
        const response = await fetch("/api/admin/me", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) {
          renderMessage("Không có quyền truy cập", "Tài khoản hiện tại chưa được xác nhận là Admin.", true);
          return;
        }
        if (pageKey === "categories") await renderAdminCategories({ user, shell });
        else if (pageKey === "materials") await renderAdminMaterials({ user, shell });
        else if (pageKey === "users") adminUsers(user);
        else adminDashboard(user);
      } catch {
        renderMessage("Không thể xác minh quyền", "Không kết nối được máy chủ để kiểm tra quyền Admin. Vui lòng thử lại.", true);
      }
      return;
    }
    if (pageKey === "library") libraryPage(user);
    else studentDashboard(user);
  });
}
