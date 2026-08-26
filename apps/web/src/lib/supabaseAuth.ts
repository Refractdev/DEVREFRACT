import type { User } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";
import {
  createSessionFromAccount,
  type Session,
} from "./session";

function loginFromEmail(email: string): string {
  const local = email.split("@")[0] || "user";
  return local.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 32);
}

export function sessionFromUser(
  user: User,
  product?: Partial<
    Pick<
      Session,
      | "githubAppInstalled"
      | "selectedRepos"
      | "connectedRepositoryIds"
      | "connectNote"
      | "githubInstallationId"
      | "githubAccountLogin"
      | "workspaceRole"
    >
  >,
): Session {
  const email = user.email ?? "";
  const meta = user.user_metadata ?? {};
  const displayName =
    (typeof meta.display_name === "string" && meta.display_name) ||
    (typeof meta.full_name === "string" && meta.full_name) ||
    loginFromEmail(email);

  const base = createSessionFromAccount({
    email,
    displayName,
    login: loginFromEmail(email),
    authMethod: "password",
  });

  return {
    ...base,
    githubAppInstalled: product?.githubAppInstalled ?? false,
    selectedRepos: product?.selectedRepos ?? [],
    connectedRepositoryIds: product?.connectedRepositoryIds,
    connectNote: product?.connectNote,
    githubInstallationId: product?.githubInstallationId,
    githubAccountLogin: product?.githubAccountLogin,
    workspaceRole: product?.workspaceRole,
  };
}

export async function signUpWithPassword(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: true; session: Session | null } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required." };
  if (!email.includes("@")) return { ok: false, error: "Enter a valid email." };
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const { data, error } = await getSupabase().auth.signUp({
    email,
    password: input.password,
    options: {
      data: { display_name: name },
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) return { ok: false, error: error.message };
  if (!data.user) return { ok: false, error: "Could not create account." };

  // Email confirmation may be required — no session until confirmed.
  if (!data.session) {
    return { ok: true, session: null };
  }
  return { ok: true, session: sessionFromUser(data.user) };
}

export async function signInWithPassword(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: Session } | { ok: false; error: string }> {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  if (error) return { ok: false, error: error.message };
  if (!data.user) return { ok: false, error: "Sign in failed." };
  return { ok: true, session: sessionFromUser(data.user) };
}

export async function requestPasswordReset(
  email: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/auth/callback` },
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signOutSupabase(): Promise<void> {
  await getSupabase().auth.signOut();
}
