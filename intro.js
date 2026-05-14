(function () {
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeStatus = document.getElementById("themeStatus");
  const themeStorageKey = "flower-password-theme-v1";

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function getPreferredTheme() {
    const savedTheme = readStorage(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function applyTheme(theme, options = {}) {
    const silent = Boolean(options.silent);
    document.body.dataset.theme = theme;
    const saved = writeStorage(themeStorageKey, theme);
    themeToggleBtn.textContent = theme === "light" ? "白天模式" : "暗夜模式";
    if (themeStatus) {
      themeStatus.textContent = theme === "light" ? "当前主题：白天模式" : "当前主题：暗夜模式";
    }

    if (!saved && !silent) {
      console.warn("Theme preference could not be saved.");
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
  });

  applyTheme(getPreferredTheme(), { silent: true });
})();