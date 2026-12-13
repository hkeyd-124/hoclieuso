const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");

if (menuToggle && primaryNav) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Mở menu" : "Đóng menu");
    primaryNav.classList.toggle("is-open", !isExpanded);
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Mở menu");
      primaryNav.classList.remove("is-open");
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Mở menu");
      primaryNav.classList.remove("is-open");
      menuToggle.focus();
    }
  });
}

const yearElement = document.querySelector("#current-year");
if (yearElement) {
  yearElement.textContent = String(new Date().getFullYear());
}

const path = window.location.pathname;
if (path.endsWith("/login.html") || path.endsWith("/register.html")) {
  const { initAuthPage } = await import("./pages/authPage.js");
  initAuthPage();
} else if (
  path.endsWith("/dashboard.html") ||
  path.endsWith("/library.html") ||
  path.endsWith("/viewer.html") ||
  path.startsWith("/admin/")
) {
  const { initProtectedPage } = await import("./pages/protectedPage.js");
  initProtectedPage();
}
