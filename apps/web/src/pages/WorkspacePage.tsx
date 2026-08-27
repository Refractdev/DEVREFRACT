import { useMemo, useState, type FormEvent } from "react";
import { Button } from "../components/ui/Button";
import {
  DataList,
  DataRow,
  DataRowMain,
  DataRowMeta,
  DataRowTitle,
  DataRowTrail,
} from "../components/ui/DataRow";
import { Card, CardBody, CardFooter, CardHeader } from "../components/ui/Card";
import { useMemoryData } from "../lib/MemoryDataContext";
import { memoryApi } from "../lib/memoryApi";
import { useToast } from "../lib/ToastContext";

function roleLabel(role: string): string {
  return role === "owner" ? "Owner" : "Member";
}

function daysAgo(iso: string): string {
  const days = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000),
  );
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export function WorkspacePage() {
  const { workspace, session, reload } = useMemoryData();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const githubInstallationId = workspace?.githubInstallationId ?? null;
  const isOwner = workspace?.role === "owner";
  const peopleCount = workspace?.members.length ?? 0;
  const org = workspace?.accountLogin ?? session.githubAccountLogin ?? "workspace";

  const you = useMemo(
    () => workspace?.members.find((m) => m.you),
    [workspace],
  );
  const others = useMemo(
    () => (workspace?.members ?? []).filter((m) => !m.you),
    [workspace],
  );
  const alone = (workspace?.members.length ?? 0) <= 1;

  async function onInvite(e: FormEvent) {
    e.preventDefault();
    if (!githubInstallationId || !isOwner) return;
    setBusy(true);
    setError(null);
    try {
      const result = await memoryApi.inviteMember({
        githubInstallationId,
        email,
      });
      await navigator.clipboard.writeText(result.inviteUrl);
      setCopiedId(result.inviteId);
      setEmail("");
      toast({ tone: "success", message: "Invite link copied" });
      reload();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create invite.";
      setError(message);
      toast({ tone: "error", message });
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite(inviteId: string, inviteEmail: string) {
    if (!githubInstallationId || !isOwner) return;
    setBusy(true);
    setError(null);
    try {
      const result = await memoryApi.inviteMember({
        githubInstallationId,
        email: inviteEmail,
      });
      await navigator.clipboard.writeText(result.inviteUrl);
      setCopiedId(inviteId);
      toast({ tone: "success", message: "Invite link copied" });
      reload();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not copy invite.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(inviteId: string) {
    setBusy(true);
    setError(null);
    try {
      await memoryApi.revokeInvite(inviteId);
      toast({ tone: "success", message: "Invite revoked" });
      reload();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not revoke invite.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(userId: string) {
    if (!githubInstallationId) return;
    setBusy(true);
    setError(null);
    try {
      await memoryApi.removeMember({ userId, githubInstallationId });
      toast({ tone: "success", message: "Person removed" });
      reload();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not remove this person.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  async function setRole(userId: string, role: "owner" | "member") {
    if (!githubInstallationId) return;
    setBusy(true);
    setError(null);
    try {
      await memoryApi.setMemberRole({ userId, githubInstallationId, role });
      toast({ tone: "success", message: "Role updated" });
      reload();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not change role.";
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page people-page">
      <header className="page-toolbar">
        <div>
          <h1 className="page-title">{org}</h1>
          <p className="page-sub">
            GitHub org · {peopleCount} {peopleCount === 1 ? "person" : "people"}
          </p>
        </div>
      </header>

      {error ? (
        <p className="settings-inline-error" role="alert">
          {error}
        </p>
      ) : null}

      <Card>
        <CardHeader
          title="People"
          meta="Who can see this Refract. Accept and merge stay on GitHub."
        />
        <CardBody>
          {alone ? (
            <div className="people-empty">
              <p className="people-empty-title">
                Only you can see this org’s memory.
              </p>
              <p className="people-empty-body">
                Invite whoever needs the Overview — the rest of the team already
                sees the Check on GitHub.
              </p>
            </div>
          ) : (
            <DataList>
              {you ? (
                <DataRow>
                  <DataRowMain>
                    <DataRowTitle>
                      {you.displayName || you.email || session.user.displayName}
                    </DataRowTitle>
                    <DataRowMeta>
                      You · {roleLabel(you.role)}
                      {you.email ? ` · ${you.email}` : ""}
                    </DataRowMeta>
                  </DataRowMain>
                  <DataRowTrail>
                    <span className="people-pill">You</span>
                  </DataRowTrail>
                </DataRow>
              ) : (
                <DataRow>
                  <DataRowMain>
                    <DataRowTitle>{session.user.displayName}</DataRowTitle>
                    <DataRowMeta>
                      You · {roleLabel(workspace?.role ?? "owner")}
                    </DataRowMeta>
                  </DataRowMain>
                  <DataRowTrail>
                    <span className="people-pill">You</span>
                  </DataRowTrail>
                </DataRow>
              )}
              {others.map((member) => (
                <DataRow key={member.userId}>
                  <DataRowMain>
                    <DataRowTitle>
                      {member.displayName || member.email || member.userId}
                    </DataRowTitle>
                    <DataRowMeta>
                      {roleLabel(member.role)}
                      {member.email ? ` · ${member.email}` : ""}
                    </DataRowMeta>
                  </DataRowMain>
                  {isOwner ? (
                    <DataRowTrail>
                      {member.role === "member" ? (
                        <Button
                          className="btn-sm"
                          disabled={busy}
                          onClick={() => void setRole(member.userId, "owner")}
                        >
                          Make Owner
                        </Button>
                      ) : (
                        <Button
                          className="btn-sm"
                          disabled={busy}
                          onClick={() => void setRole(member.userId, "member")}
                        >
                          Make Member
                        </Button>
                      )}
                      <Button
                        className="btn-sm"
                        disabled={busy}
                        onClick={() => void remove(member.userId)}
                      >
                        Remove
                      </Button>
                    </DataRowTrail>
                  ) : null}
                </DataRow>
              ))}
            </DataList>
          )}
        </CardBody>
        {isOwner ? (
          <CardFooter>
            <form className="people-invite" onSubmit={(e) => void onInvite(e)}>
              <label className="field people-invite-field">
                <span className="field-label">Invite email</span>
                <input
                  className="auth-input"
                  type="email"
                  autoComplete="email"
                  placeholder="teammate@acme.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <Button type="submit" variant="primary" disabled={busy}>
                {busy ? "Inviting…" : "Copy invite link"}
              </Button>
            </form>
          </CardFooter>
        ) : null}
      </Card>

      {isOwner && (workspace?.invites.length ?? 0) > 0 ? (
        <Card>
          <CardHeader title="Pending invites" />
          <CardBody>
            <DataList>
              {workspace?.invites.map((invite) => (
                <DataRow key={invite.id}>
                  <DataRowMain>
                    <DataRowTitle>{invite.email}</DataRowTitle>
                    <DataRowMeta>
                      Invited {daysAgo(invite.createdAt)} · Expires{" "}
                      {new Date(invite.expiresAt).toLocaleDateString()}
                    </DataRowMeta>
                  </DataRowMain>
                  <DataRowTrail>
                    <Button
                      className="btn-sm"
                      disabled={busy}
                      onClick={() => void copyInvite(invite.id, invite.email)}
                    >
                      {copiedId === invite.id ? "Copied" : "Resend"}
                    </Button>
                    <Button
                      className="btn-sm"
                      disabled={busy}
                      onClick={() => void revoke(invite.id)}
                    >
                      Revoke
                    </Button>
                  </DataRowTrail>
                </DataRow>
              ))}
            </DataList>
          </CardBody>
        </Card>
      ) : null}

      <p className="people-foot">
        Accept and merge stay on GitHub. This page only decides who can see
        Refract for {org}.
      </p>
    </section>
  );
}
