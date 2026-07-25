import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  analyzeHead,
  computeBlastRadius,
  ENGINE_VERSION,
} from "../index.js";
import type { FileMap } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURES = join(__dirname, "..", "..", "fixtures");

const CONTEXT = {
  analysisRunId: "run_understanding",
  repositoryId: "repo_understanding",
  pullRequestId: "pr_understanding",
};

function loadFixtureTree(name: string): FileMap {
  const root = join(FIXTURES, name);
  const files: FileMap = {};

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(tsx?|jsx?|json)$/.test(entry.name)) {
        const rel = relative(root, full).replace(/\\/g, "/");
        files[rel] = readFileSync(full, "utf8");
      }
    }
  }

  walk(root);
  return files;
}

describe("Understanding Layer — Phase A", () => {
  const files = loadFixtureTree("understanding");
  const result = analyzeHead({ files, context: CONTEXT });
  const u = result.understanding;

  it("exposes understanding on AnalyzeHeadResult (engine 0.6)", () => {
    expect(result.engineVersion).toBe(ENGINE_VERSION);
    expect(ENGINE_VERSION).toBe("0.16.0");
    expect(u).toBeDefined();
    expect(u.summary.moduleCount).toBeGreaterThan(0);
  });

  it("builds a correct repository map", () => {
    const map = u.repositoryMap;
    expect(map.dependencies.present).toBe(true);
    expect(map.dependencies.grade).toBe("proven");
    expect(map.dependencies.dependencies).toContain("react");
    expect(map.dependencies.dependencies).toContain("next");
    expect(map.configFiles).toEqual(
      expect.arrayContaining(["package.json", "tsconfig.json"]),
    );
    expect(map.languages.some((l) => l.language === "typescript")).toBe(true);
    expect(map.frameworks.some((f) => f.id === "react" && f.grade === "proven")).toBe(
      true,
    );
    expect(map.frameworks.some((f) => f.id === "next")).toBe(true);
    expect(map.directories).toContain("src/features/checkout");
    expect(map.entryPoints.some((e) => e.path.endsWith("App.tsx"))).toBe(true);
    expect(
      map.claims.every((c) =>
        ["proven", "qualified", "unknown", "contradicted"].includes(c.grade),
      ),
    ).toBe(true);
  });

  it("builds a correct dependency graph with exports and reverse edges", () => {
    const g = u.graph;
    expect(g.modules).toContain(
      "src/features/checkout/CheckoutPage.tsx",
    );
    expect(g.modules).toContain("src/features/checkout/checkoutApi.ts");

    const pageImports = g.edges.filter(
      (e) =>
        e.kind === "imports" &&
        e.fromFile === "src/features/checkout/CheckoutPage.tsx",
    );
    expect(pageImports.length).toBeGreaterThan(0);

    const importEdge =
      pageImports.find(
        (e) =>
          e.toFile === "src/features/checkout/checkoutApi.ts" ||
          e.to === "src/features/checkout/checkoutApi.ts",
      ) ??
      result.graph?.edges.find(
        (e) =>
          e.kind === "imports" &&
          e.fromFile === "src/features/checkout/CheckoutPage.tsx" &&
          e.to === "src/features/checkout/checkoutApi.ts",
      );

    expect(importEdge).toBeDefined();

    expect(
      g.exports.some(
        (ex) =>
          ex.filePath === "src/features/checkout/checkoutApi.ts" &&
          ex.name === "fetchCheckout",
      ),
    ).toBe(true);

    expect(g.importedBy["src/features/checkout/checkoutApi.ts"]).toContain(
      "src/features/checkout/CheckoutPage.tsx",
    );

    const blast = computeBlastRadius(
      "src/features/checkout/checkoutApi.ts",
      g,
    );
    expect(blast.direct.length).toBeGreaterThan(0);
    expect(blast.grade).toBe("proven");
    expect(blast.direct).toContain(
      "src/features/checkout/CheckoutPage.tsx",
    );
  });

  it("infers ownership reasonably with evidence", () => {
    const byPath = Object.fromEntries(
      u.ownership.map((o) => [o.filePath, o]),
    );

    const page = byPath["src/features/checkout/CheckoutPage.tsx"];
    expect(page).toBeDefined();
    expect(page!.primary).toBe("presentation");
    expect(page!.grade).not.toBe("unknown");
    expect(page!.evidence.length).toBeGreaterThan(0);
    // Mixed: UI + fetch in same file → competing responsibilities noted or multi-resp
    expect(
      page!.responsibilities.includes("presentation") ||
        page!.uncertainty.includes("competing_responsibilities"),
    ).toBe(true);

    const api = byPath["src/features/checkout/checkoutApi.ts"];
    expect(api!.primary).toBe("data_access");
    expect(api!.evidence.some((e) => e.includes("ast_network") || e.includes("data_access"))).toBe(
      true,
    );

    const validate = byPath["src/features/checkout/validateCheckout.ts"];
    expect(validate!.primary).toBe("business_logic");

    const util = byPath["src/lib/format.ts"];
    expect(util!.primary).toBe("utility");

    const svc = byPath["src/services/paymentService.ts"];
    expect(svc!.primary).toBe("data_access");
  });

  it("discovers checkout domain with mixed responsibilities", () => {
    expect(u.domains.length).toBeGreaterThan(0);
    const checkout = u.domains.find((d) => d.name === "checkout");
    expect(checkout).toBeDefined();
    expect(checkout!.files).toEqual(
      expect.arrayContaining([
        "src/features/checkout/CheckoutPage.tsx",
        "src/features/checkout/checkoutApi.ts",
        "src/features/checkout/validateCheckout.ts",
      ]),
    );
    expect(checkout!.mixed).toBe(true);
    expect(checkout!.note).toMatch(/mixed/i);
    expect(checkout!.grade).not.toBe("unknown");
    expect(checkout!.evidence.some((e) => e.startsWith("domain_root_path:"))).toBe(
      true,
    );
  });

  it("marks low-confidence / unknown cases safely (flat fixture)", () => {
    const flat = analyzeHead({
      files: loadFixtureTree("understanding-flat"),
      context: CONTEXT,
    });
    const fu = flat.understanding;

    expect(fu.repositoryMap.dependencies.present).toBe(false);
    expect(fu.repositoryMap.dependencies.grade).toBe("unknown");
    expect(fu.summary.unknowns).toContain("dependency_manifest");

    // No features/domains path → domain boundaries unknown claim
    const domainClaim = fu.claims.find((c) => c.claimKey === "domain_boundaries");
    expect(domainClaim?.grade).toBe("unknown");
    expect(fu.domains.length).toBe(0);

    // Path-only utils without strong AST → may be utility via path or unknown — never invented domains
    for (const o of fu.ownership) {
      expect(["proven", "qualified", "unknown", "contradicted"]).toContain(
        o.grade,
      );
      if (o.grade === "unknown") {
        expect(o.primary).toBe("unknown");
      }
    }
  });
});
