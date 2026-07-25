import { NavLink, Outlet } from "react-router-dom";
import type { MemoryRepository } from "@devrefract/shared";
import type { Session } from "../../lib/session";
import { SETTINGS_NAV } from "./shared";

export function SettingsLayout({
  repositories,
  connected,
}: {
  session: Session;
  repositories: MemoryRepository[];
  connected: boolean;
}) {
  const protectedCount = repositories.filter(
    (r) => r.installState === "enforced",
  ).length;

  const meta = !connected
    ? "Connect GitHub to protect repositories"
    : repositories.length === 0
      ? "Connected · add repositories to Scope"
      : `${repositories.length} in scope · ${protectedCount} protected`;

  return (
    <section className="page settings-page">
      <div className="settings-toolbar">
        <div>
          <h1 className="settings-title">Settings</h1>
          <p className="settings-sub">{meta}</p>
        </div>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {SETTINGS_NAV.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              className={({ isActive }) => (isActive ? "active" : undefined)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="settings-body">
          <Outlet />
        </div>
      </div>
    </section>
  );
}
