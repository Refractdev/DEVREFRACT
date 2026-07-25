import type {
  DomainArea,
  OwnershipAssignment,
  Responsibility,
  UnderstandingGraph,
} from "./types.js";

const DOMAIN_ROOT_RE =
  /^(?<root>(?:src\/)?(?:features|domains|modules|app)\/([^/]+))\//;
const PAGES_RE = /^(?<root>(?:src\/)?pages\/([^/]+))\//;
const FLAT_FEATURE_RE =
  /^(?<root>(?:src\/)?([^/]+))\// ;

function candidateRoots(files: string[]): Map<string, string[]> {
  const buckets = new Map<string, string[]>();

  for (const file of files) {
    const norm = file.replace(/\\/g, "/");
    let root: string | undefined;
    let name: string | undefined;

    const feat = DOMAIN_ROOT_RE.exec(norm);
    if (feat?.groups?.root) {
      root = feat.groups.root;
      name = feat[2];
    } else {
      const page = PAGES_RE.exec(norm);
      if (page?.groups?.root) {
        root = page.groups.root;
        name = page[2];
      }
    }

    if (!root || !name) continue;
    if (
      ["components", "hooks", "lib", "utils", "shared", "api", "services"].includes(
        name,
      )
    ) {
      continue;
    }

    const list = buckets.get(root) ?? [];
    list.push(norm);
    buckets.set(root, list);
  }

  // Flat heuristic: only if features/domains not found and we have multi-file folders
  if (buckets.size === 0) {
    const byTop = new Map<string, string[]>();
    for (const file of files) {
      const norm = file.replace(/\\/g, "/");
      const m = FLAT_FEATURE_RE.exec(norm);
      if (!m?.groups?.root) continue;
      const segment = m[2];
      if (
        !segment ||
        ["src", "app", "components", "hooks", "lib", "utils", "shared"].includes(
          segment,
        )
      ) {
        continue;
      }
      const root = m.groups.root;
      const list = byTop.get(root) ?? [];
      list.push(norm);
      byTop.set(root, list);
    }
    for (const [root, list] of byTop) {
      if (list.length >= 2) buckets.set(root, list);
    }
  }

  return buckets;
}

function summarizeMixed(
  responsibilities: Responsibility[],
): { mixed: boolean; note?: string } {
  const meaningful = responsibilities.filter((r) => r !== "unknown");
  const unique = [...new Set(meaningful)];
  if (unique.length < 2) return { mixed: false };
  const labels = unique.map((r) => {
    switch (r) {
      case "presentation":
        return "UI";
      case "data_access":
        return "API/data access";
      case "business_logic":
        return "business rules";
      case "utility":
        return "utilities";
      case "configuration":
        return "configuration";
      case "domain":
        return "domain logic";
      default:
        return r;
    }
  });
  return {
    mixed: true,
    note: `${labels.join(", ")} mixed together`,
  };
}

/**
 * Discover bounded domain/feature areas from path structure + ownership mix.
 * Low-signal flat repos yield empty or unknown-grade domains — never invented.
 */
export function discoverDomains(
  codeFiles: string[],
  ownership: OwnershipAssignment[],
  graph: UnderstandingGraph,
): DomainArea[] {
  const ownershipByPath = new Map(ownership.map((o) => [o.filePath, o]));
  const buckets = candidateRoots(codeFiles.filter((f) => /\.(tsx?|jsx?)$/.test(f)));

  if (buckets.size === 0) {
    return [];
  }

  const domains: DomainArea[] = [];

  for (const [rootPath, files] of [...buckets.entries()].sort((a, b) =>
    a[0].localeCompare(b[0]),
  )) {
    const name = rootPath.split("/").pop() ?? rootPath;
    const responsibilities = new Set<Responsibility>();
    const evidence: string[] = [`domain_root_path:${rootPath}`];
    const uncertainty: string[] = [];
    let knownOwnership = 0;

    for (const f of files) {
      const o = ownershipByPath.get(f);
      if (!o) {
        uncertainty.push(`missing_ownership:${f}`);
        continue;
      }
      if (o.primary !== "unknown" && o.grade !== "unknown") {
        knownOwnership += 1;
        responsibilities.add(o.primary);
        for (const r of o.responsibilities) responsibilities.add(r);
      } else {
        uncertainty.push(`unknown_ownership:${f}`);
      }
    }

    // Cross-file import cohesion within domain boosts confidence
    let internalImports = 0;
    for (const e of graph.codeGraph.edges) {
      if (e.kind !== "imports") continue;
      if (files.includes(e.fromFile) && files.includes(e.to)) {
        internalImports += 1;
      }
    }
    if (internalImports > 0) {
      evidence.push(`internal_imports:${internalImports}`);
    }

    const respList = [...responsibilities];
    const { mixed, note } = summarizeMixed(respList);
    if (mixed) evidence.push("mixed_responsibilities_observed");

    const ratio = files.length === 0 ? 0 : knownOwnership / files.length;
    let confidence = Math.round(35 + ratio * 40 + Math.min(20, internalImports * 5));
    let grade: DomainArea["grade"] = "qualified";

    if (ratio < 0.4) {
      grade = "unknown";
      confidence = Math.min(confidence, 30);
      uncertainty.push("insufficient_ownership_evidence");
    } else if (ratio >= 0.7 && (mixed || internalImports > 0)) {
      grade = "proven";
      confidence = Math.min(92, confidence + 10);
    }

    if (files.length < 2) {
      grade = "qualified";
      confidence = Math.min(confidence, 55);
      uncertainty.push("single_file_domain_weak");
    }

    domains.push({
      id: `domain:${name}`,
      name,
      rootPath,
      files: [...files].sort(),
      responsibilities: respList.length > 0 ? respList : ["unknown"],
      mixed,
      confidence,
      grade,
      evidence,
      note: mixed
        ? note
        : respList.length === 1
          ? `Primarily ${respList[0]}`
          : undefined,
      uncertainty,
    });
  }

  return domains;
}
