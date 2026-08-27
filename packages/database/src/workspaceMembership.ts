import { createHash, randomBytes } from "node:crypto";

export type InstallationRole = "owner" | "member";

export type InviteStatus = "pending" | "accepted" | "revoked" | "expired";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type WorkspaceMember = {
  userId: string;
  role: InstallationRole;
  email?: string;
  displayName?: string;
  createdAt: string;
};

export type WorkspaceInvite = {
  id: string;
  email: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
  invitedBy: string;
};

export type InviteMemberResult =
  | {
      status: "created" | "rotated";
      inviteId: string;
      token: string;
      email: string;
      expiresAt: string;
    }
  | { status: "already_member" }
  | { status: "invalid_email" }
  | { status: "not_found" }
  | { status: "forbidden" };

export type AcceptInviteResult =
  | {
      status: "accepted" | "already_member";
      installationId: string;
      githubInstallationId: number;
      accountLogin?: string;
      role: InstallationRole;
    }
  | { status: "not_found" | "expired" | "revoked" | "email_mismatch" };

export type SetMemberRoleResult = "ok" | "not_found" | "last_owner";

export type RemoveMemberResult = "ok" | "not_found" | "last_owner";

export function normalizeInviteEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isInviteEmail(email: string): boolean {
  const value = normalizeInviteEmail(email);
  const at = value.indexOf("@");
  return at > 0 && at < value.length - 1 && !value.includes(" ");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createInviteToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("hex");
  return { token, tokenHash: hashInviteToken(token) };
}

export function inviteExpiresAt(now = Date.now()): string {
  return new Date(now + INVITE_TTL_MS).toISOString();
}
