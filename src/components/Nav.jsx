import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useLang, useUI } from "../i18n/LangContext.jsx";

// 毛玻璃吸顶导航。品牌回首页；区块链接在首页内平滑滚动，跨页则先回首页再滚动。
// 窄屏：三个区块链接收进汉堡抽屉；语言切换与 GitHub 常驻。
const THEME_CONFIG = {
  white: {
    next: "paper",
    labelZh: "⚪ 纯白",
    labelEn: "⚪ White",
    titleZh: "当前：纯白亮色（点击切换为暖纸浅色）",
    titleEn: "Current: Pure White (Click for Warm Paper)",
  },
  paper: {
    next: "dark",
    labelZh: "📜 暖纸",
    labelEn: "📜 Paper",
    titleZh: "当前：暖纸浅色（点击切换为原版暗色）",
    titleEn: "Current: Warm Paper (Click for Dark Theme)",
  },
  dark: {
    next: "white",
    labelZh: "🌙 暗色",
    labelEn: "🌙 Dark",
    titleZh: "当前：原版暗色（点击切换为纯白亮色）",
    titleEn: "Current: Dark Theme (Click for Pure White)",
  },
};

export default function Nav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { lang, toggle } = useLang();
  const t = useUI();
  const [menuOpen, setMenuOpen] = useState(false);

  // 路由变化后自动收起菜单
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  function goSection(e, id) {
    e.preventDefault();
    setMenuOpen(false);
    const scroll = () =>
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    if (pathname === "/") {
      scroll();
    } else {
      navigate("/");
      // 等首页挂载后再滚动
      setTimeout(scroll, 60);
    }
  }

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem("aipath-theme");
      if (THEME_CONFIG[saved]) return saved;
    } catch {}
    return "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("aipath-theme", theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => THEME_CONFIG[prev]?.next || "white");
  };

  const currentTheme = THEME_CONFIG[theme] || THEME_CONFIG.white;

  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link className="brand" to="/">
          <span className="brand-dot">AI</span>{lang === "zh" ? " 通识课" : " Essentials"}
        </Link>

        <div className={`nav-links${menuOpen ? " open" : ""}`}>
          <a href="/#idea" onClick={(e) => goSection(e, "idea")}>
            {t.nav.idea}
          </a>
          <a href="/#path" onClick={(e) => goSection(e, "path")}>
            {t.nav.path}
          </a>
          <a href="/#usage" onClick={(e) => goSection(e, "usage")}>
            {t.nav.usage}
          </a>
        </div>

        <div className="nav-actions">
          <button
            className="nav-theme"
            onClick={toggleTheme}
            aria-label={lang === "zh" ? "切换主题" : "Switch Theme"}
            title={lang === "zh" ? currentTheme.titleZh : currentTheme.titleEn}
          >
            {lang === "zh" ? currentTheme.labelZh : currentTheme.labelEn}
          </button>
          <button
            className="nav-lang"
            onClick={toggle}
            aria-label={t.nav.switchLang}
            title={t.nav.switchLang}
          >
            {lang === "zh" ? "EN" : "中"}
          </button>
          <a
            className="nav-github"
            href="https://github.com/buynao/aipath"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.nav.github}
            title={t.nav.github}
          >
            <svg
              viewBox="0 0 16 16"
              width="20"
              height="20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path>
            </svg>
          </a>
          <button
            className="nav-burger"
            aria-label={t.nav.menu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {menuOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>
    </nav>
  );
}
