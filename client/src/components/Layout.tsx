import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { MenuIcon, XIcon, LeafIcon, SearchIcon, ArrowUpIcon } from "lucide-react";
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const navItems = [
  { label: "首页", hash: "#hero" },
  { label: "食谱分类", hash: "#recipes" },
  { label: "营养科普", hash: "#science" },
  { label: "食材热量查询", hash: "#calculator" },
  { label: "关于", hash: "#about" },
];

const SECTION_NAV_EVENT = "litebites:section-request";

function getHeaderOffset() {
  return window.innerWidth < 768 ? 76 : 72;
}

function scrollElementIntoView(hash: string) {
  const el = document.querySelector(hash);
  if (!el) return false;

  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - getHeaderOffset());
  window.scrollTo({ top, behavior: "smooth" });
  return true;
}

/** 平滑滚动到锚点，并先通知首页挂载目标分段 */
function scrollToHash(hash: string) {
  window.dispatchEvent(new CustomEvent(SECTION_NAV_EVENT, { detail: { hash } }));

  if (window.location.hash !== hash) {
    window.history.pushState(null, "", hash);
  }

  [0, 80, 180, 360].forEach((delay) => {
    window.setTimeout(() => scrollElementIntoView(hash), delay);
  });
}

function focusRecipeSearch() {
  scrollToHash("#recipes");
  const focusInput = (attempt = 0) => {
    const input = document.querySelector<HTMLInputElement>("#recipe-search-input");
    if (input) {
      input.focus();
      return;
    }
    if (attempt < 8) {
      window.setTimeout(() => focusInput(attempt + 1), 120);
    }
  };
  window.setTimeout(() => focusInput(), 300);
}

/** 根据滚动位置判断当前激活的锚点 */
function useActiveHash(hashes: string[]) {
  const [activeHash, setActiveHash] = useState(hashes[0]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 100;
      let current = hashes[0];
      for (const h of hashes) {
        const el = document.querySelector(h);
        if (el && el.getBoundingClientRect().top + window.scrollY <= scrollPos) {
          current = h;
        }
      }
      setActiveHash(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hashes]);

  return activeHash;
}

const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showBackTop, setShowBackTop] = useState(false);
  const activeHash = useActiveHash(navItems.map((n) => n.hash));

  useEffect(() => {
    const handleScroll = () => setShowBackTop(window.scrollY > 420);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Topbar - 固定顶部 */}
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 h-full flex items-center justify-between">
          {/* 品牌 Logo + 名称 */}
          <UniversalLink
            to="#hero"
            onClick={(e) => { e.preventDefault(); scrollToHash("#hero"); }}
            className="flex items-center gap-2 text-foreground hover:text-primary transition-colors"
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground">
              <LeafIcon className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg hidden sm:inline">轻食记</span>
          </UniversalLink>

          {/* 桌面端导航 */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <UniversalLink
                key={item.hash}
                to={item.hash}
                onClick={(e) => { e.preventDefault(); scrollToHash(item.hash); }}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeHash === item.hash
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground"
                }`}
              >
                {item.label}
              </UniversalLink>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <button
              className="p-2 rounded-lg text-foreground hover:bg-accent transition-colors"
              onClick={focusRecipeSearch}
              aria-label="搜索食谱"
            >
              <SearchIcon className="w-5 h-5" />
            </button>

            {/* 移动端汉堡菜单按钮 */}
            <button
              className="md:hidden p-2 rounded-lg text-foreground hover:bg-accent transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
            >
              {mobileOpen ? (
                <XIcon className="w-5 h-5" />
              ) : (
                <MenuIcon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* 移动端抽屉菜单 */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          {/* 遮罩层 */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          {/* 菜单面板 */}
          <div className="absolute top-16 left-0 right-0 bg-card border-b border-border shadow-lg rounded-b-2xl p-4 space-y-1">
            {navItems.map((item) => (
              <UniversalLink
                key={item.hash}
                to={item.hash}
                onClick={(e) => { e.preventDefault(); scrollToHash(item.hash); setMobileOpen(false); }}
                className={`block px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  activeHash === item.hash
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-accent/60 hover:text-accent-foreground"
                }`}
              >
                {item.label}
              </UniversalLink>
            ))}
          </div>
        </div>
      )}

      {/* 内容区域 - pt-16 为 Topbar 预留空间 */}
      <main className="pt-16">
        <Outlet />
      </main>

      {showBackTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed right-4 bottom-5 z-40 w-11 h-11 rounded-full bg-primary/70 text-primary-foreground shadow-lg shadow-primary/20 backdrop-blur-sm hover:bg-primary/85 transition-all flex items-center justify-center"
          aria-label="回到顶部"
        >
          <ArrowUpIcon className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};

export default Layout;
