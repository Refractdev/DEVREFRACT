import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { MemoryAccount, MemoryRepository } from "@devrefract/shared";
import type { Session } from "../lib/session";
import { CommandPalette } from "./CommandPalette";
import { Icon, type IconName } from "./ui/Icon";
import { Logo } from "./ui/Logo";

const NAV: ReadonlyArray<{
  to: string;
  label: string;
  end: boolean;
  icon: IconName;
}> = [
  { to: "/", label: "Overview", end: true, icon: "overview" },
  { to: "/repositories", label: "Repositories", end: false, icon: "repo" },
  { to: "/pull-requests", label: "Pull requests", end: false, icon: "pull-request" },
  { to: "/insights", label: "Insights", end: false, icon: "insights" },
];

const MOD_KEY =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
    ? "⌘"
    : "Ctrl";

/** Remount key for page enter — keep Settings shell stable across sections. */
function pageTransitionKey(pathname: string): string {
  if (pathname === "/settings" || pathname.startsWith("/settings/")) {
    return "settings";
  }
  return pathname;
}

export function AppShell({
  session,
  online,
  repositories,
  account: _account,
}: {
  session: Session;
  online: boolean;
  repositories: MemoryRepository[];
  account: MemoryAccount;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const footRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(e: MouseEvent) {
      if (footRef.current && !footRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [menuOpen]);

  const handle = session.user.login || session.user.displayName;
  const displayLabel = session.user.displayName || handle;
  const initials =
    displayLabel.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "DR";
  const email = session.user.email ?? "";
  const avatarUrl = session.user.avatarDataUrl;
  const showEmail =
    Boolean(email) &&
    !/\.(local|dev)$/i.test(email) &&
    !/github\.local/i.test(email) &&
    !/@local\./i.test(email);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Link to="/">
            <Logo variant="mark" size={18} className="sidebar-brand-mark" />
            <span className="sidebar-brand-name">DevRefract</span>
          </Link>
        </div>

        <button
          type="button"
          className="sidebar-search"
          onClick={() => setPaletteOpen(true)}
          aria-label="Open command palette"
        >
          <Icon name="search" size={15} className="sidebar-search-icon" />
          <span className="sidebar-search-label">Search</span>
          <kbd className="sidebar-search-kbd">{MOD_KEY}K</kbd>
        </button>

        <nav className="sidebar-nav" aria-label="Primary">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "sidebar-item active" : "sidebar-item"
              }
            >
              <Icon name={item.icon} size={16} className="sidebar-item-icon" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot" ref={footRef}>
          <button
            type="button"
            className="sidebar-user"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <span className="sidebar-avatar" aria-hidden>
              {avatarUrl ? (
                <img className="sidebar-avatar-img" src={avatarUrl} alt="" />
              ) : (
                initials
              )}
              {!online ? <span className="sidebar-avatar-offline" /> : null}
            </span>
            <span className="sidebar-user-meta">
              <span className="sidebar-user-name">{displayLabel}</span>
            </span>
            <Icon name="chevron-down" size={12} className="sidebar-user-chevron" />
          </button>
          {menuOpen ? (
            <div className="sidebar-menu" role="menu">
              <div className="sidebar-menu-header">
                <p className="sidebar-menu-handle">{handle}</p>
                {showEmail ? (
                  <p className="sidebar-menu-meta">{email}</p>
                ) : null}
              </div>
              <button
                type="button"
                className="sidebar-menu-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/settings/protection");
                }}
              >
                <Icon name="settings" size={15} className="sidebar-menu-item-icon" />
                <span>Settings</span>
              </button>
              <div className="sidebar-menu-sep" aria-hidden />
              <button
                type="button"
                className="sidebar-menu-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/logout");
                }}
              >
                <Icon name="logout" size={15} className="sidebar-menu-item-icon" />
                <span>Sign out</span>
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      <div className="app-main">
        <main className="main">
          <div
            key={pageTransitionKey(location.pathname)}
            className="page-transition"
          >
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        repositories={repositories}
        onOpenAccount={() => {
          setPaletteOpen(false);
          navigate("/settings/protection");
        }}
      />
    </div>
  );
}
