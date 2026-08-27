import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { MemoryRepository } from "@devrefract/shared";

export type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  group: string;
  run: () => void;
};

type Props = {
  open: boolean;
  onClose: () => void;
  repositories: MemoryRepository[];
  onOpenAccount: () => void;
};

export function CommandPalette({
  open,
  onClose,
  repositories,
  onOpenAccount,
}: Props) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const actions = useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [
      {
        id: "home",
        label: "Overview",
        hint: "Home",
        group: "Navigate",
        run: () => navigate("/"),
      },
      {
        id: "repos",
        label: "Repositories",
        group: "Navigate",
        run: () => navigate("/repositories"),
      },
      {
        id: "prs",
        label: "Pull requests",
        group: "Navigate",
        run: () => navigate("/pull-requests"),
      },
      {
        id: "insights",
        label: "Insights",
        group: "Navigate",
        run: () => navigate("/insights"),
      },
      {
        id: "people",
        label: "People",
        hint: "Workspace",
        group: "Navigate",
        run: () => navigate("/workspace"),
      },
      {
        id: "settings",
        label: "Settings",
        hint: "Protection · Scope · Account",
        group: "Navigate",
        run: () => onOpenAccount(),
      },
      {
        id: "connect",
        label: "Connect GitHub",
        group: "Navigate",
        run: () => navigate("/install"),
      },
      {
        id: "signout",
        label: "Sign out",
        group: "Account",
        run: () => navigate("/logout"),
      },
    ];
    for (const repo of repositories) {
      list.push({
        id: `repo-${repo.id}`,
        label: `${repo.ownerLogin}/${repo.name}`,
        hint: "Repository",
        group: "Repositories",
        run: () => navigate(`/repositories/${repo.id}`),
      });
    }
    return list;
  }, [navigate, onOpenAccount, repositories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && filtered[active]) {
        e.preventDefault();
        filtered[active].run();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, filtered, active]);

  if (!open) return null;

  return (
    <div
      className="palette-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Go to…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          aria-autocomplete="list"
        />
        {filtered.length === 0 ? (
          <p className="palette-empty">No matches</p>
        ) : (
          <ul className="palette-list" role="listbox">
            {filtered.map((action, i) => (
              <li key={action.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  className={
                    i === active ? "palette-item active" : "palette-item"
                  }
                  onMouseEnter={() => setActive(i)}
                  onClick={() => {
                    action.run();
                    onClose();
                  }}
                >
                  <span className="mono">{action.label}</span>
                  <span className="faint">{action.hint ?? action.group}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="palette-hint">↑↓ navigate · Enter open · Esc close</p>
      </div>
    </div>
  );
}
