(function () {
  const core = window.FlowerPasswordCore;
  if (!core) {
    throw new Error("FlowerPasswordCore is not available.");
  }

  const passwordEl = document.getElementById("password");
  const keyEl = document.getElementById("key");
  const code16El = document.getElementById("code16");
  const code4El = document.getElementById("code4");
  const code6El = document.getElementById("code6");
  const code8El = document.getElementById("code8");
  const code16TitleEl = document.getElementById("code16Title");
  const code8TitleEl = document.getElementById("code8Title");
  const special16ToggleRowEl = document.getElementById("special16ToggleRow");
  const special8ToggleRowEl = document.getElementById("special8ToggleRow");
  const special16ModeTitleEl = document.getElementById("special16ModeTitle");
  const special16ModeHintEl = document.getElementById("special16ModeHint");
  const special8ModeTitleEl = document.getElementById("special8ModeTitle");
  const special8ModeHintEl = document.getElementById("special8ModeHint");
  const strengthLabelEl = document.getElementById("strengthLabel");
  const strengthBarEl = document.getElementById("strengthBar");
  const strengthHintEl = document.getElementById("strengthHint");
  const statusEl = document.getElementById("status");
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const generateBtn = document.getElementById("generateBtn");
  const copy16Btn = document.getElementById("copy16Btn");
  const copy4Btn = document.getElementById("copy4Btn");
  const copy6Btn = document.getElementById("copy6Btn");
  const copy8Btn = document.getElementById("copy8Btn");
  const clearBtn = document.getElementById("clearBtn");
  const select16Btn = document.getElementById("select16Btn");
  const select4Btn = document.getElementById("select4Btn");
  const select6Btn = document.getElementById("select6Btn");
  const select8Btn = document.getElementById("select8Btn");
  const clearHistoryBtn = document.getElementById("clearHistoryBtn");
  const historyPrevBtn = document.getElementById("historyPrevBtn");
  const historyNextBtn = document.getElementById("historyNextBtn");
  const historyPageLabel = document.getElementById("historyPageLabel");
  const historyListEl = document.getElementById("historyList");
  const special16ToggleEl = document.getElementById("special16Toggle");
  const special8ToggleEl = document.getElementById("special8Toggle");

  const historyStorageKey = "flower-password-history-v1";
  const themeStorageKey = "flower-password-theme-v1";
  const historyPageSize = 2;
  let lastStoredSignature = "";
  let historyPageIndex = 0;
  let lastGenerated = null;

  function setStatus(message, kind = "info") {
    statusEl.textContent = message;
    statusEl.style.color = kind === "error" ? "#fecaca" : kind === "warn" ? "#fde68a" : "#a7f3d0";
  }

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

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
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

    if (!saved && !silent) {
      setStatus("主题已切换，但无法保存到本地；下次打开时可能恢复默认。", "warn");
    }
  }

  function getHistoryPageCount(items) {
    return Math.max(1, Math.ceil(items.length / historyPageSize));
  }

  function updateStrength(password) {
    const strength = core.getStrength(password);
    strengthLabelEl.textContent = strength.label;
    strengthHintEl.textContent = strength.hint;
    strengthBarEl.style.width = `${strength.percent}%`;
    strengthBarEl.style.background = strength.percent < 35
      ? "linear-gradient(90deg, #ef4444 0%, #f97316 100%)"
      : strength.percent < 70
        ? "linear-gradient(90deg, #f59e0b 0%, #eab308 100%)"
        : "linear-gradient(90deg, #22c55e 0%, #38bdf8 100%)";
  }

  function updateModeUI() {
    const specialModeEnabled = special16ToggleEl.checked;
    const special8ModeEnabled = special8ToggleEl.checked;
    special16ToggleRowEl.classList.toggle("active", specialModeEnabled);
    special16ModeTitleEl.textContent = specialModeEnabled ? "16 位特殊码" : "16 位普通码";
    special16ModeHintEl.textContent = specialModeEnabled
      ? "大写字母、数字、小写字母，以及 ! @ # $ % ^ & * ( ) + - / . 等特殊字符"
      : "大写字母、数字、小写字母";
    code16TitleEl.textContent = specialModeEnabled ? "16 位特殊字符码" : "16 位推荐码";

    special8ToggleRowEl.classList.toggle("active", special8ModeEnabled);
    special8ModeTitleEl.textContent = special8ModeEnabled ? "8 位特殊码" : "8 位普通码";
    special8ModeHintEl.textContent = special8ModeEnabled ? "字母数字 + 特殊符号" : "大写字母、小写字母、数字";
    code8TitleEl.textContent = special8ModeEnabled ? "8 位特殊字符码" : "8 位普通码";
  }

  function clearResultDisplay(message = "输入完整后点击生成按钮。") {
    code16El.textContent = "等待生成";
    code8El.textContent = "等待生成";
    code6El.textContent = "等待生成";
    code4El.textContent = "等待生成";
    code16El.classList.add("empty");
    code8El.classList.add("empty");
    code6El.classList.add("empty");
    code4El.classList.add("empty");
    lastGenerated = null;
    setStatus(message, "info");
  }

  function loadHistory() {
    try {
      return JSON.parse(readStorage(historyStorageKey) || "[]");
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    return writeStorage(historyStorageKey, JSON.stringify(items.slice(0, 8)));
  }

  function clearHistoryOnLoad() {
    removeStorage(historyStorageKey);
    lastStoredSignature = "";
    historyPageIndex = 0;
  }

  function formatTime(timestamp) {
    return new Date(timestamp).toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function renderHistory() {
    const items = loadHistory();
    if (!items.length) {
      historyListEl.innerHTML = '<div class="history-empty">还没有历史记录。生成一次密码后会自动保存最近结果。</div>';
      historyPageLabel.textContent = "0 / 0";
      historyPrevBtn.disabled = true;
      historyNextBtn.disabled = true;
      return;
    }

    const pageCount = getHistoryPageCount(items);
    if (historyPageIndex >= pageCount) {
      historyPageIndex = pageCount - 1;
    }

    const startIndex = historyPageIndex * historyPageSize;
    const visibleItems = items.slice(startIndex, startIndex + historyPageSize);
    historyPageLabel.textContent = `${historyPageIndex + 1} / ${pageCount}`;
    historyPrevBtn.disabled = historyPageIndex <= 0;
    historyNextBtn.disabled = historyPageIndex >= pageCount - 1;

    historyListEl.innerHTML = visibleItems.map((item, offset) => {
      const index = startIndex + offset;
      const legacyCode32 = item.code32 || "";
      const code8 = item.code8 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 8) : "—");
      const code6 = item.code6 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 6) : "—");
      const code4 = item.code4 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 4) : "—");

      return `
        <article class="history-item">
          <div class="history-top">
            <div class="history-key">${escapeHtml(item.key)}</div>
            <div class="history-meta">${formatTime(item.timestamp)} · ${escapeHtml(item.strength)} · ${escapeHtml(item.mode || "标准模式")}</div>
          </div>
          <div class="history-code">16 位：${escapeHtml(item.code16)}</div>
          <div class="history-code">8 位：${escapeHtml(code8)}</div>
          <div class="history-code">6 位：${escapeHtml(code6)}</div>
          <div class="history-code">4 位：${escapeHtml(code4)}</div>
          <div class="history-actions">
            <button class="secondary" type="button" data-history-copy="16" data-history-index="${index}">复制 16 位</button>
            <button class="secondary" type="button" data-history-copy="8" data-history-index="${index}">复制 8 位</button>
            <button class="secondary" type="button" data-history-copy="6" data-history-index="${index}">复制 6 位</button>
            <button class="secondary" type="button" data-history-copy="4" data-history-index="${index}">复制 4 位</button>
          </div>
        </article>
      `;
    }).join("");

    historyListEl.querySelectorAll("[data-history-copy]").forEach(button => {
      button.addEventListener("click", async () => {
        const index = Number(button.getAttribute("data-history-index"));
        const copyType = button.getAttribute("data-history-copy");
        const item = loadHistory()[index];
        if (!item) {
          return;
        }

        const legacyCode32 = item.code32 || "";
        const copyValue = copyType === "16"
          ? item.code16
          : copyType === "8"
            ? (item.code8 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 8) : ""))
            : copyType === "6"
              ? (item.code6 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 6) : ""))
              : (item.code4 || (legacyCode32 ? core.deriveNumericCode(legacyCode32, 4) : ""));
        await copyText(copyValue);
      });
    });
  }

  function storeHistory(password, key, result) {
    const mode = special16ToggleEl.checked ? "特殊字符模式" : "标准模式";
    const signature = `${key}\u0000${mode}\u0000${result.code16}\u0000${result.code8}\u0000${result.code6}\u0000${result.code4}`;
    if (signature === lastStoredSignature) {
      return { saved: true, deduped: true };
    }

    const items = loadHistory();
    const nextItem = {
      key,
      code16: result.code16,
      code8: result.code8,
      code6: result.code6,
      code4: result.code4,
      strength: core.getStrength(password).label,
      mode,
      timestamp: Date.now()
    };

    const deduped = [nextItem, ...items.filter(item => item.key !== key || item.mode !== mode || item.code16 !== result.code16 || item.code8 !== result.code8 || item.code6 !== result.code6 || item.code4 !== result.code4)].slice(0, 8);
    const saved = saveHistory(deduped);
    if (saved) {
      lastStoredSignature = signature;
      historyPageIndex = 0;
      renderHistory();
      return { saved: true, deduped: false };
    }

    return { saved: false, deduped: false };
  }

  function renderGeneratedResult(result) {
    code16El.textContent = result.code16;
    code8El.textContent = result.code8;
    code6El.textContent = result.code6;
    code4El.textContent = result.code4;
    code16El.classList.remove("empty");
    code8El.classList.remove("empty");
    code6El.classList.remove("empty");
    code4El.classList.remove("empty");
    lastGenerated = result;
    setStatus("已生成，可以直接复制。", "info");
  }

  function generateCurrent() {
    const password = passwordEl.value.trim();
    const key = keyEl.value.trim();

    updateModeUI();
    updateStrength(password);

    if (!password || !key) {
      setStatus("请先输入记忆密码和区分代号。", "error");
      return null;
    }

    const result = core.generatePassword(password, key, {
      special16: special16ToggleEl.checked,
      special8: special8ToggleEl.checked
    });
    renderGeneratedResult(result);

    const storageResult = storeHistory(password, key, result);
    if (storageResult.saved) {
      if (!storageResult.deduped) {
        setStatus("已生成并保存到历史记录。", "info");
      }
    } else {
      setStatus("已生成，但历史记录无法保存：当前浏览器可能禁用了本地存储或空间不足。", "warn");
    }

    return result;
  }

  async function copyText(text) {
    if (!text) {
      setStatus("当前没有可复制的内容。", "error");
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setStatus("已复制到剪贴板。", "info");
        return;
      }
    } catch {
      // fallback below
    }

    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "readonly");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.focus();
    temp.select();

    try {
      const copied = document.execCommand("copy");
      if (!copied) {
        throw new Error("execCommand returned false");
      }
      setStatus("已复制到剪贴板（已使用兼容方案）。", "warn");
    } catch {
      setStatus("复制失败：请手动选中结果后再复制，并检查浏览器的剪贴板权限。", "error");
    } finally {
      document.body.removeChild(temp);
    }
  }

  function selectText(element) {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
    setStatus("已选中文本，按 Ctrl/Cmd + C 复制。", "info");
  }

  passwordEl.addEventListener("input", () => {
    updateModeUI();
    updateStrength(passwordEl.value.trim());
    clearResultDisplay();
  });

  keyEl.addEventListener("input", () => {
    updateModeUI();
    updateStrength(passwordEl.value.trim());
    clearResultDisplay();
  });

  generateBtn.addEventListener("click", generateCurrent);
  copy16Btn.addEventListener("click", () => copyText(lastGenerated && lastGenerated.code16));
  copy8Btn.addEventListener("click", () => copyText(lastGenerated && lastGenerated.code8));
  copy6Btn.addEventListener("click", () => copyText(lastGenerated && lastGenerated.code6));
  copy4Btn.addEventListener("click", () => copyText(lastGenerated && lastGenerated.code4));

  clearBtn.addEventListener("click", () => {
    passwordEl.value = "";
    keyEl.value = "";
    updateStrength("");
    updateModeUI();
    clearResultDisplay("内容已清空，请重新输入并点击生成。");
    passwordEl.focus();
  });

  clearHistoryBtn.addEventListener("click", () => {
    const removed = removeStorage(historyStorageKey);
    lastStoredSignature = "";
    historyPageIndex = 0;
    renderHistory();
    if (removed) {
      setStatus("历史记录已清空。", "info");
    } else {
      setStatus("历史记录看起来已经无法从本地移除，可能是浏览器禁用了本地存储。", "warn");
    }
  });

  historyPrevBtn.addEventListener("click", () => {
    if (historyPageIndex > 0) {
      historyPageIndex -= 1;
      renderHistory();
    }
  });

  historyNextBtn.addEventListener("click", () => {
    const items = loadHistory();
    const pageCount = getHistoryPageCount(items);
    if (historyPageIndex < pageCount - 1) {
      historyPageIndex += 1;
      renderHistory();
    }
  });

  select16Btn.addEventListener("click", () => selectText(code16El));
  select8Btn.addEventListener("click", () => selectText(code8El));
  select6Btn.addEventListener("click", () => selectText(code6El));
  select4Btn.addEventListener("click", () => selectText(code4El));

  special16ToggleEl.addEventListener("change", () => {
    updateModeUI();
    updateStrength(passwordEl.value.trim());
    clearResultDisplay("模式已切换，请重新点击生成。");
  });

  special8ToggleEl.addEventListener("change", () => {
    updateModeUI();
    updateStrength(passwordEl.value.trim());
    clearResultDisplay("模式已切换，请重新点击生成。");
  });

  themeToggleBtn.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
  });

  applyTheme(getPreferredTheme(), { silent: true });
  updateStrength("");
  updateModeUI();
  clearHistoryOnLoad();
  renderHistory();
  clearResultDisplay();

  const regressionReport = core.verifyRegressionVectors();
  if (regressionReport.passed) {
    if (regressionReport.checked > 0) {
      setStatus(`算法校验通过：${regressionReport.checked} 组固定样例一致。`, "info");
    }
  } else {
    const firstMismatch = regressionReport.mismatches[0];
    setStatus(`算法校验失败：${firstMismatch.label} 的输出与预期不一致。`, "error");
    console.warn("Flower Password regression mismatch", regressionReport.mismatches);
  }
})();