import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { MemoryAccount, MemoryRepository } from "@devrefract/shared";
import type { WorkspaceSnapshot } from "../lib/memoryApi";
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
  { to: "/workspace", label: "People", end: false, icon: "users" },
  { to: "/settings/protection", label: "Settings", end: false, icon: "settings" },
];

const MOD_KEY =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
    ? "⌘"
    : "Ctrl";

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
  workspace,
  onSwitchWorkspace,
}: {
  session: Session;
  online: boolean;
  repositories: MemoryRepository[];
  account: MemoryAccount;
  workspace: WorkspaceSnapshot | null;
  onSwitchWorkspace: (githubInstallationId: number) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const footRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSwitcherOpen(false);
        setNavOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!menuOpen && !switcherOpen) return;
    function onPointer(e: MouseEvent) {
      const target = e.target as Node;
      if (footRef.current && !footRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(target)) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [menuOpen, switcherOpen]);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  const handle = session.user.login || session.user.displayName;
  const orgLabel =
    workspace?.accountLogin ||
    session.githubAccountLogin ||
    "Workspace";
  const installations = workspace?.installations ?? [];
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
      {navOpen ? (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      <aside className={navOpen ? "sidebar open" : "sidebar"}>
        <div className="sidebar-brand">
          <Link to="/">
            <Logo variant="mark" size={18} className="sidebar-brand-mark" />
            <span className="sidebar-brand-name">DevRefract</span>
          </Link>
        </div>

        <div className="sidebar-switcher" ref={switcherRef}>
          <button
            type="button"
            className="sidebar-switcher-btn"
            onClick={() => setSwitcherOpen((v) => !v)}
            aria-expanded={switcherOpen}
            aria-haspopup="listbox"
            aria-label="Switch workspace"
          >
            <span className="sidebar-switcher-name">{orgLabel}</span>
            <Icon name="chevron-down" size={12} />
          </button>
          {switcherOpen ? (
            <div className="sidebar-switcher-menu" role="listbox">
              {installations.map((row) => {
                const active =
                  row.githubInstallationId ===
                  (workspace?.githubInstallationId ??
                    session.githubInstallationId);
                return (
                  <button
                    key={row.githubInstallationId}
                    type="button"
                    className={
                      active
                        ? "sidebar-switcher-item active"
                        : "sidebar-switcher-item"
                    }
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setSwitcherOpen(false);
                      if (!active) onSwitchWorkspace(row.githubInstallationId);
                    }}
                  >
                    <span>{row.accountLogin}</span>
                    <span className="sidebar-switcher-role">
                      {row.role === "owner" ? "Owner" : "Member"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}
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
              className={({ isActive }) => {
                const active =
                  item.to.startsWith("/settings")
                    ? location.pathname.startsWith("/settings")
                    : isActive;
                return active ? "sidebar-item active" : "sidebar-item";
              }}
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
        <div className="mobile-topbar">
          <button
            type="button"
            className="mobile-topbar-btn"
            onClick={() => setNavOpen(true)}
          >
            Menu
          </button>
          <span className="sidebar-brand-name">DevRefract</span>
        </div>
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
