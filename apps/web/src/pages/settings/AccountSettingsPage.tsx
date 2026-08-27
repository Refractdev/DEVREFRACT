import { useEffect, useId, useRef, useState } from "react";
import { Button, ButtonLink } from "../../components/ui/Button";
import { useSession } from "../../lib/SessionContext";
import { useToast } from "../../lib/ToastContext";
import {
  composeDisplayName,
  type Session,
  type ThemePreference,
} from "../../lib/session";
import { authLabel, isStubDisplayName, isStubEmail } from "./shared";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_LINKS = 3;
const AVATAR_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function splitName(session: Session): { first: string; last: string } {
  if (session.user.firstName || session.user.lastName) {
    return {
      first: session.user.firstName ?? "",
      last: session.user.lastName ?? "",
    };
  }
  const handle = session.user.login || session.user.displayName;
  const raw = isStubDisplayName(session.user.displayName)
    ? handle
    : session.user.displayName || handle;
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  return {
    first: parts[0] ?? "",
    last: parts.length > 1 ? parts.slice(1).join(" ") : "",
  };
}

export function AccountSettingsPage({ session }: { session: Session }) {
  const { setSession } = useSession();
  const { toast } = useToast();
  const fileId = useId();
  const fileRef = useRef<HTMLInputElement>(null);

  const handle = session.user.login || session.user.displayName;
  const email = session.user.email ?? "";
  const showEmail = !isStubEmail(email);
  const initial = splitName(session);

  const [firstName, setFirstName] = useState(initial.first);
  const [lastName, setLastName] = useState(initial.last);
  const [avatarDataUrl, setAvatarDataUrl] = useState(
    session.user.avatarDataUrl ?? "",
  );
  const [links, setLinks] = useState<string[]>(() => {
    const existing = session.user.links?.filter(Boolean) ?? [];
    return existing.length > 0 ? existing : [""];
  });
  const [theme, setTheme] = useState<ThemePreference>(
    session.user.theme ?? "system",
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const next = splitName(session);
    setFirstName(next.first);
    setLastName(next.last);
    setAvatarDataUrl(session.user.avatarDataUrl ?? "");
    const existing = session.user.links?.filter(Boolean) ?? [];
    setLinks(existing.length > 0 ? existing : [""]);
    setTheme(session.user.theme ?? "system");
  }, [session]);

  const displayPreview =
    composeDisplayName(firstName, lastName, handle) || handle;
  const initials = displayPreview
    .split(/[\s/_-]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function onPickAvatar(file: File | null) {
    setError(null);
    setSaved(false);
    if (!file) return;
    if (!AVATAR_TYPES.has(file.type)) {
      setError("Use PNG, JPEG, or WebP.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Image must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setAvatarDataUrl(result);
    };
    reader.onerror = () => setError("Could not read that image.");
    reader.readAsDataURL(file);
  }

  function updateLink(index: number, value: string) {
    setSaved(false);
    setLinks((prev) => prev.map((l, i) => (i === index ? value : l)));
  }

  function addLink() {
    if (links.length >= MAX_LINKS) return;
    setSaved(false);
    setLinks((prev) => [...prev, ""]);
  }

  function onSave() {
    setError(null);
    const displayName = composeDisplayName(firstName, lastName, handle);
    const cleanedLinks = links.map((l) => l.trim()).filter(Boolean);
    setSession({
      ...session,
      user: {
        ...session.user,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        displayName,
        avatarDataUrl: avatarDataUrl || undefined,
        links: cleanedLinks,
        theme,
      },
    });
    setSaved(true);
    toast({ tone: "success", message: "Settings saved" });
  }

  return (
    <>
      <div className="settings-group">
        <header className="settings-group-head">
          <h2>Profile</h2>
          <p>How you appear in DevRefract on this device.</p>
        </header>
        <div className="settings-surface">
          {showEmail ? (
            <div className="settings-row">
              <div>
                <div className="settings-row-label">Email</div>
                <p className="settings-row-desc">Sign-in address.</p>
              </div>
              <span className="settings-row-value mono">{email}</span>
            </div>
          ) : null}

          <div className="settings-row settings-row-stack">
            <div className="settings-profile-image">
              <div>
                <div className="settings-row-label">Profile Image</div>
                <p className="settings-row-desc">
                  PNG, JPEG, or WebP up to 2 MB.
                </p>
              </div>
              <div className="settings-profile-image-controls">
                {avatarDataUrl ? (
                  <img
                    className="avatar-lg avatar-lg-img"
                    src={avatarDataUrl}
                    alt=""
                  />
                ) : (
                  <span className="avatar-lg" aria-hidden>
                    {initials || "?"}
                  </span>
                )}
                <div className="settings-profile-image-actions">
                  <input
                    ref={fileRef}
                    id={fileId}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="visually-hidden"
                    onChange={(e) =>
                      onPickAvatar(e.target.files?.[0] ?? null)
                    }
                  />
                  <Button
                    type="button"
                    variant="default"
                    className="btn-sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    Upload image
                  </Button>
                  {avatarDataUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="btn-sm"
                      onClick={() => {
                        setAvatarDataUrl("");
                        setSaved(false);
                        if (fileRef.current) fileRef.current.value = "";
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="settings-row settings-row-fields">
            <label className="settings-field">
              <span className="settings-row-label">First Name</span>
              <input
                className="settings-input"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  setSaved(false);
                }}
                autoComplete="given-name"
              />
            </label>
            <label className="settings-field">
              <span className="settings-row-label">Last Name</span>
              <input
                className="settings-input"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  setSaved(false);
                }}
                autoComplete="family-name"
              />
            </label>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-label">Handle</div>
              <p className="settings-row-desc">
                Your DevRefract username on this device.
              </p>
            </div>
            <span className="settings-row-value mono">@{handle}</span>
          </div>

          {links.map((link, index) => (
            <div className="settings-row settings-row-fields" key={`link-${index}`}>
              <label className="settings-field settings-field-grow">
                <span className="settings-row-label">Link {index + 1}</span>
                <input
                  className="settings-input"
                  type="url"
                  placeholder="https://"
                  value={link}
                  onChange={(e) => updateLink(index, e.target.value)}
                  autoComplete="url"
                />
              </label>
            </div>
          ))}

          {links.length < MAX_LINKS ? (
            <div className="settings-row settings-row-actions">
              <Button type="button" variant="ghost" className="btn-sm" onClick={addLink}>
                Add link
              </Button>
            </div>
          ) : null}

          <div className="settings-row settings-row-actions">
            <div className="settings-save-meta">
              {error ? (
                <p className="settings-inline-error" role="alert">
                  {error}
                </p>
              ) : saved ? (
                <p className="settings-save-ok">Saved on this device.</p>
              ) : (
                <p className="settings-row-desc">
                  Changes stay local until cloud accounts ship.
                </p>
              )}
            </div>
            <Button type="button" variant="primary" className="btn-sm" onClick={onSave}>
              Save
            </Button>
          </div>
        </div>
      </div>

      <div className="settings-group">
        <header className="settings-group-head">
          <h2>Appearance</h2>
          <p>Theme for the DevRefract web app.</p>
        </header>
        <div className="settings-surface">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Theme</div>
              <p className="settings-row-desc">
                System follows your OS. Dark is the default product look.
              </p>
            </div>
            <select
              className="settings-select"
              value={theme}
              onChange={(e) => {
                const next = e.target.value as ThemePreference;
                setTheme(next);
                setSession({
                  ...session,
                  user: { ...session.user, theme: next },
                });
                setSaved(false);
              }}
              aria-label="Theme"
            >
              <option value="system">System</option>
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </div>
        </div>
      </div>

      <div className="settings-group">
        <header className="settings-group-head">
          <h2>Account</h2>
          <p>Sign-in and session on this device.</p>
        </header>
        <div className="settings-surface">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Sign-in</div>
              <p className="settings-row-desc">
                How you authenticate to DevRefract.
              </p>
            </div>
            <span className="settings-row-value">
              {authLabel(session.authMethod)}
            </span>
          </div>
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Sign out</div>
              <p className="settings-row-desc">
                End this session on this device.
              </p>
            </div>
            <ButtonLink variant="ghost" to="/logout" className="btn-sm">
              Sign out
            </ButtonLink>
          </div>
        </div>
      </div>
    </>
  );
}
