/**
 * Shared Security detection context — uses Understanding when available.
 * Never invents architecture; only adjusts confidence / skip decisions.
 */

import type { RepositoryUnderstanding } from "../understanding/types.js";

export interface SecurityPathContext {
  /** Path looks like tests / fixtures / mocks / stories */
  isTestOrFixture: boolean;
  /** Path looks like config / env / secrets module */
  isConfigLike: boolean;
  /** Path looks like data access / db / repository */
  isDataAccessLike: boolean;
  /** Ownership primary when known */
  ownershipPrimary?: string;
  /** Domain name when known */
  domainName?: string;
  /** Confidence delta to apply (−30..+10) */
  confidenceAdjust: number;
  /** Human-readable context notes for Evidence */
  notes: string[];
}

const TEST_PATH =
  /(^|\/)(__tests__|__mocks__|tests?|spec|fixtures?|stories|mocks?)(\/|$)/i;
const TEST_FILE = /\.(test|spec|stories)\.[tj]sx?$/i;
const CONFIG_PATH =
  /(^|\/)(config|configs|env|secrets?|credentials?)(\/|$)|(^|\/).*config\.[tj]sx?$/i;
const DATA_ACCESS_PATH =
  /(^|\/)(data[_-]?access|db|database|repositories?|models?|sql)(\/|$)/i;

export function assessSecurityPath(
  filePath: string,
  understanding?: RepositoryUnderstanding,
): SecurityPathContext {
  const norm = filePath.replace(/\\/g, "/");
  const isTestOrFixture = TEST_PATH.test(norm) || TEST_FILE.test(norm);
  const isConfigLike = CONFIG_PATH.test(norm);
  const isDataAccessLike = DATA_ACCESS_PATH.test(norm);

  const notes: string[] = [];
  let confidenceAdjust = 0;

  if (isTestOrFixture) {
    confidenceAdjust -= 25;
    notes.push("Path appears to be test/fixture/mock — lower confidence");
  }
  if (isConfigLike) {
    confidenceAdjust += 8;
    notes.push("Path appears configuration-related — higher relevance");
  }
  if (isDataAccessLike) {
    confidenceAdjust += 6;
    notes.push("Path appears data-access related — higher relevance for sink risks");
  }

  let ownershipPrimary: string | undefined;
  let domainName: string | undefined;

  if (understanding) {
    const own = understanding.ownership.find((o) => o.filePath === norm);
    if (own) {
      ownershipPrimary = own.primary;
      if (own.primary === "unknown" || own.grade === "unknown") {
        confidenceAdjust -= 4;
        notes.push("Ownership unknown — Evidence incomplete");
      } else {
        notes.push(`Ownership: ${own.primary} (${own.grade})`);
      }
      if (own.primary === "data_access") {
        confidenceAdjust += 4;
      }
    }

    const domains = understanding.domains.filter(
      (d) =>
        d.files.some((f) => f.replace(/\\/g, "/") === norm) ||
        norm.startsWith(d.rootPath.replace(/\\/g, "/") + "/"),
    );
    if (domains.length > 0) {
      domains.sort((a, b) => b.rootPath.length - a.rootPath.length);
      domainName = domains[0]!.name;
      notes.push(`Domain: ${domainName}`);
    }
  }

  confidenceAdjust = Math.max(-30, Math.min(10, confidenceAdjust));

  return {
    isTestOrFixture,
    isConfigLike,
    isDataAccessLike,
    ownershipPrimary,
    domainName,
    confidenceAdjust,
    notes,
  };
}

/** Placeholder / demo values that must not fire secret detectors. */
export const PLACEHOLDER_SECRET_VALUES = new Set(
  [
    "",
    "x",
    "xx",
    "xxx",
    "xxxx",
    "*****",
    "changeme",
    "change-me",
    "password",
    "secret",
    "token",
    "your-api-key",
    "your_api_key",
    "api-key-here",
    "insert-key-here",
    "todo",
    "placeholder",
    "example",
    "test",
    "testing",
    "dummy",
    "sample",
    "none",
    "null",
    "undefined",
    "n/a",
    "na",
  ].map((s) => s.toLowerCase()),
);

export function looksLikePlaceholder(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (PLACEHOLDER_SECRET_VALUES.has(v)) return true;
  if (/^(your|my|the)[-_\s]?[a-z]+([-_\s]?[a-z]+)?$/i.test(v)) return true;
  if (/^<.*>$/.test(value.trim())) return true;
  if (/^\$\{.+\}$/.test(value.trim())) return true;
  if (/process\.env/i.test(value)) return true;
  return false;
}

/** Heuristic entropy: length + charset diversity (not a crypto proof). */
export function roughEntropyScore(value: string): number {
  const v = value.replace(/\s/g, "");
  if (v.length < 8) return 0;
  let classes = 0;
  if (/[a-z]/.test(v)) classes++;
  if (/[A-Z]/.test(v)) classes++;
  if (/[0-9]/.test(v)) classes++;
  if (/[^a-zA-Z0-9]/.test(v)) classes++;
  return Math.min(100, v.length * 2 + classes * 12);
}
