import type { Act } from "@devrefract/shared";

/**
 * Finding presentation templates — trust UX for every Instance.
 */
export type FindingSeverity = "low" | "medium" | "high";

export interface FindingPresentation {
  title: string;
  severity: FindingSeverity;
  confidence: number;
  category: string;
  snippet: string;
  whyProblem: string;
  whyActionSafe: string;
}

const TEMPLATES: Record<
  string,
  Omit<FindingPresentation, "snippet" | "whyActionSafe" | "confidence"> & {
    baseConfidence: number;
    whyAdvise: string;
    whyCorrect: string;
  }
> = {
  duplicate_logic: {
    title: "Duplicated logic across helpers",
    severity: "medium",
    category: "code-quality",
    baseConfidence: 78,
    whyProblem:
      "Near-identical implementations drift apart and multiply bugs when only one copy is fixed.",
    whyAdvise: "Cross-file or ambiguous duplicates stay Advise — no architecture moves.",
    whyCorrect:
      "Same-module forwarder to canonical helper — local, reversible, signature-preserving.",
  },
  fetch_in_component: {
    title: "API request inside React component",
    severity: "high",
    category: "react-data",
    baseConfidence: 92,
    whyProblem:
      "HTTP calls in UI components couple presentation to networking, hurt testing, and often duplicate fetch logic across views.",
    whyAdvise:
      "Fetch not in a simple useEffect+setState pattern — Advise only.",
    whyCorrect:
      "Same-file hook extraction for useEffect-bound fetch; behavior and deps preserved.",
  },
  effect_deps_gap: {
    title: "Effect missing dependency",
    severity: "high",
    category: "react-effects",
    baseConfidence: 90,
    whyProblem:
      "Effects that close over values without listing them in the dependency array risk stale closures and inconsistent UI.",
    whyAdvise: "Proposed deps could not be proven as value-space bindings — Correct refused.",
    whyCorrect:
      "Adds only resolvable value bindings to the dependency array; reversible mechanical change.",
  },
  state_explosion: {
    title: "Excessive local state in one component",
    severity: "medium",
    category: "react-state",
    baseConfidence: 88,
    whyProblem:
      "Many useState hooks in one component usually means missing structure and makes refactors error-prone.",
    whyAdvise:
      "No dead/write-only hooks and no contiguous useState block eligible for hook extract.",
    whyCorrect:
      "Removes dead hooks, rewrites write-only → useRef, or extracts contiguous useState into use*LocalState.",
  },
  effect_leak: {
    title: "Effect timer without cleanup",
    severity: "high",
    category: "react-effects",
    baseConfidence: 94,
    whyProblem:
      "Timers without cleanup leak work across unmounts and can update state on unmounted components.",
    whyAdvise: "Cleanup transform could not be applied safely.",
    whyCorrect: "Inserts clearInterval/clearTimeout in the effect return — local and reversible.",
  },
  prop_drilling: {
    title: "Prop drilling through intermediate components",
    severity: "medium",
    category: "react-architecture",
    baseConfidence: 80,
    whyProblem:
      "Forwarding many unused props through wrappers obscures ownership and inflates component APIs.",
    whyAdvise: "Multi-child, spread attrs, or props used in body — bounded Correct refused.",
    whyCorrect:
      "Introduces Context provider for a single child that receives all forwarded props.",
  },
  dead_state: {
    title: "Dead React state",
    severity: "low",
    category: "react-state",
    baseConfidence: 85,
    whyProblem:
      "State that is never read adds noise and often comes from unfinished AI iterations.",
    whyAdvise: "Pattern not eligible for removal or write-only rewrite.",
    whyCorrect:
      "Removes unused useState or rewrites write-only useState → useRef when setter-only.",
  },
  business_logic_in_ui: {
    title: "Business logic inside UI component",
    severity: "high",
    category: "architecture",
    baseConfidence: 75,
    whyProblem:
      "Domain rules in presentation components make reuse and testing harder and blur layer boundaries.",
    whyAdvise:
      "No nested pure helper (function / const-arrow) with enough arith+branch density — Advise only.",
    whyCorrect:
      "Extracts nested pure helpers into a domain/ module and rewires imports — bounded, reversible.",
  },
  layer_violation: {
    title: "Layer / ownership boundary violation",
    severity: "medium",
    category: "architecture",
    baseConfidence: 82,
    whyProblem:
      "UI modules depending on API/domain internals (or the reverse) breaks separation of concerns.",
    whyAdvise: "No existing services/domain module to shim the import onto.",
    whyCorrect:
      "Rewrites import to an existing services/ or domain/ module already in the repo.",
  },
  missing_timeout: {
    title: "Network call in effect without abort/timeout",
    severity: "medium",
    category: "react-data",
    baseConfidence: 82,
    whyProblem:
      "Fetches inside useEffect without AbortSignal can race after unmount and hang UI work.",
    whyAdvise:
      "Pattern too complex for AbortController wiring, or abort already present.",
    whyCorrect:
      "Injects AbortController + signal and merges controller.abort() into existing cleanup (or adds cleanup).",
  },
  missing_error_boundary: {
    title: "Missing error boundary around app shell",
    severity: "medium",
    category: "react-architecture",
    baseConfidence: 72,
    whyProblem:
      "Without an error boundary, render failures can blank the whole tree with no recovery UI.",
    whyAdvise: "App export or JSX return not eligible for mechanical wrap.",
    whyCorrect:
      "Adds minimal ErrorBoundary scaffold and wraps App return — reversible.",
  },
  secret_in_source: {
    title: "Hardcoded secret detected in source",
    severity: "high",
    category: "security",
    baseConfidence: 90,
    whyProblem:
      "Credentials stored in source can leak via git history, forks, logs, and client bundles.",
    whyAdvise:
      "Advise only — moving secrets requires deployment/env context; Refract never auto-rotates credentials.",
    whyCorrect: "N/A",
  },
  dangerous_code_execution: {
    title: "Dangerous dynamic code execution",
    severity: "high",
    category: "security",
    baseConfidence: 92,
    whyProblem:
      "eval / Function / string timers execute untrusted or opaque strings as code and enable injection.",
    whyAdvise:
      "Advise only — replacing execution logic needs human understanding of intent.",
    whyCorrect: "N/A",
  },
  unsafe_command_execution: {
    title: "Unsafe shell / process execution",
    severity: "high",
    category: "security",
    baseConfidence: 88,
    whyProblem:
      "Dynamic child_process commands can enable remote command injection when input is attacker-controlled.",
    whyAdvise:
      "Advise only — hardening requires proving input trust boundaries.",
    whyCorrect: "N/A",
  },
  sql_injection_risk: {
    title: "SQL built from dynamic strings",
    severity: "high",
    category: "security",
    baseConfidence: 86,
    whyProblem:
      "String-built SQL with interpolated values is a classic injection sink when input is not strictly bound.",
    whyAdvise:
      "Advise only — prefer parameterized queries / safe ORM APIs; automatic rewrite is not proven.",
    whyCorrect: "N/A",
  },
  weak_cryptography: {
    title: "Weak cryptography for security-sensitive value",
    severity: "medium",
    category: "security",
    baseConfidence: 84,
    whyProblem:
      "Predictable randomness or deprecated hashes weaken tokens, sessions, and password material.",
    whyAdvise:
      "Advise only — Math.random→crypto rewrites are refused unless identifier semantics are proven.",
    whyCorrect: "N/A",
  },
  architecture_contract_violation: {
    title: "Architecture contract violation",
    severity: "high",
    category: "architecture",
    baseConfidence: 95,
    whyProblem:
      "The repository violates a checked-in Architecture Contract (boundaries, dependencies, or parse integrity).",
    whyAdvise:
      "Advise only — restore the boundary or update the contract with human review.",
    whyCorrect: "N/A",
  },
};

export function presentFinding(input: {
  signatureId: string;
  act: Act;
  correctionReady: boolean;
  filePath: string;
  startLine: number;
  endLine: number;
  source?: string;
  confidenceBoost?: number;
}): FindingPresentation {
  const t = TEMPLATES[input.signatureId] ?? {
    title: input.signatureId,
    severity: "medium" as const,
    category: "other",
    baseConfidence: 60,
    whyProblem: "Structural Signature instance.",
    whyAdvise: "No automatic Correct available.",
    whyCorrect: "Deterministic local transform.",
  };

  const snippet = excerpt(input.source, input.startLine, input.endLine);
  let confidence = t.baseConfidence + (input.confidenceBoost ?? 0);
  if (input.correctionReady) confidence = Math.min(99, confidence + 4);
  confidence = Math.max(0, Math.min(100, confidence));

  return {
    title: t.title,
    severity: t.severity,
    confidence,
    category: t.category,
    snippet,
    whyProblem: t.whyProblem,
    whyActionSafe: input.correctionReady ? t.whyCorrect : t.whyAdvise,
  };
}

function excerpt(
  source: string | undefined,
  startLine: number,
  endLine: number,
): string {
  if (!source) return "";
  const lines = source.split(/\r?\n/);
  const from = Math.max(0, startLine - 1);
  const to = Math.min(lines.length, Math.max(startLine, endLine));
  return lines.slice(from, to).join("\n").slice(0, 400);
}
