/**
 * Local-only auth until real OAuth/password APIs exist.
 * Never claims a live identity provider exchange.
 */

const ACCOUNTS_KEY = "devrefract.accounts.v1";

export type LocalAccount = {
  email: string;
  /** Demo-only storage — not production security */
  password: string;
  displayName: string;
  createdAt: string;
};

function readAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LocalAccount[];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: LocalAccount[]): void {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function signUpLocal(input: {
  name: string;
  email: string;
  password: string;
}): { ok: true; account: LocalAccount } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Name is required." };
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter a valid email." };
  }
  if (input.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }
  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  const account: LocalAccount = {
    email,
    password: input.password,
    displayName: name,
    createdAt: new Date().toISOString(),
  };
  writeAccounts([...accounts, account]);
  return { ok: true, account };
}

export function signInLocal(input: {
  email: string;
  password: string;
}): { ok: true; account: LocalAccount } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const accounts = readAccounts();
  const account = accounts.find((a) => a.email === email);
  if (!account || account.password !== input.password) {
    return { ok: false, error: "Invalid email or password." };
  }
  return { ok: true, account };
}

export function loginFromEmail(email: string): string {
  const local = email.split("@")[0] || "user";
  return local.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 32);
}
