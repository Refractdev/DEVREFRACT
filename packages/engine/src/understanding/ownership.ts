import ts from "typescript";
import type { ParsedFile } from "../parsing/index.js";
import type { StructuralModel } from "../structural/index.js";
import { inferModuleLayer, type ModuleLayer } from "../graph/index.js";
import type {
  OwnershipAssignment,
  Responsibility,
  UnderstandingGraph,
} from "./types.js";

interface Signal {
  responsibility: Responsibility;
  weight: number;
  evidence: string;
  source: "path" | "ast" | "import" | "export";
}

function pathSignals(filePath: string): Signal[] {
  const p = filePath.replace(/\\/g, "/").toLowerCase();
  const signals: Signal[] = [];

  if (
    p.includes("/components/") ||
    p.includes("/pages/") ||
    p.includes("/views/") ||
    p.includes("/ui/") ||
    /(^|\/)app\/.*\/page\.tsx?$/.test(p)
  ) {
    signals.push({
      responsibility: "presentation",
      weight: 3,
      evidence: `path_suggests_presentation:${filePath}`,
      source: "path",
    });
  }
  if (
    p.includes("/hooks/") ||
    /(^|\/)use[a-z0-9].*\.tsx?$/.test(p.split("/").pop() ?? "")
  ) {
    signals.push({
      responsibility: "presentation",
      weight: 2,
      evidence: "path_suggests_hook_layer",
      source: "path",
    });
  }
  if (
    p.includes("/api/") ||
    p.includes("/services/") ||
    p.includes("/repositories/") ||
    p.includes("/data/")
  ) {
    signals.push({
      responsibility: "data_access",
      weight: 3,
      evidence: `path_suggests_data_access:${filePath}`,
      source: "path",
    });
  }
  if (p.includes("/domain/") || p.includes("/features/")) {
    signals.push({
      responsibility: "domain",
      weight: 2,
      evidence: "path_under_domain_or_features",
      source: "path",
    });
  }
  if (
    p.includes("/utils/") ||
    p.includes("/lib/") ||
    p.includes("/helpers/") ||
    p.includes("/shared/")
  ) {
    signals.push({
      responsibility: "utility",
      weight: 3,
      evidence: "path_suggests_utility",
      source: "path",
    });
  }
  if (
    /(^|\/)(config|configs)\//.test(p) ||
    /\.config\.(ts|js|mjs)$/.test(p) ||
    p.endsWith("package.json") ||
    /tsconfig.*\.json$/.test(p)
  ) {
    signals.push({
      responsibility: "configuration",
      weight: 4,
      evidence: "path_or_name_suggests_configuration",
      source: "path",
    });
  }

  return signals;
}

function layerToResponsibility(layer: ModuleLayer): Responsibility | undefined {
  switch (layer) {
    case "ui":
    case "hook":
      return "presentation";
    case "api":
      return "data_access";
    case "util":
      return "utility";
    default:
      return undefined;
  }
}

function astSignals(
  file: ParsedFile,
  structural: StructuralModel,
): Signal[] {
  const signals: Signal[] = [];
  const { filePath, sourceFile } = file;
  const funcs = structural.functions.filter((f) => f.filePath === filePath);
  const base = (filePath.split("/").pop() ?? "").replace(/\.(tsx?|jsx?)$/, "");

  if (/^(validate|calculate|compute|authorize|price)/i.test(base)) {
    signals.push({
      responsibility: "business_logic",
      weight: 5,
      evidence: `filename_suggests_business:${base}`,
      source: "ast",
    });
  }

  if (funcs.some((f) => f.kind === "component")) {
    signals.push({
      responsibility: "presentation",
      weight: 4,
      evidence: "ast_react_component",
      source: "ast",
    });
  }
  if (funcs.some((f) => f.kind === "hook")) {
    signals.push({
      responsibility: "presentation",
      weight: 3,
      evidence: "ast_react_hook",
      source: "ast",
    });
  }

  let hasFetch = false;
  let hasBusinessLike = false;
  let hasJsx = false;

  const visit = (node: ts.Node) => {
    if (
      ts.isJsxElement(node) ||
      ts.isJsxSelfClosingElement(node) ||
      ts.isJsxFragment(node)
    ) {
      hasJsx = true;
    }
    if (
      (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      node.parent
    ) {
      let name: string | undefined;
      if (ts.isFunctionDeclaration(node) && node.name) name = node.name.text;
      else if (
        ts.isVariableDeclaration(node.parent) &&
        ts.isIdentifier(node.parent.name)
      ) {
        name = node.parent.name.text;
      }
      if (
        name &&
        /^(validate|calculate|compute|authorize|price|checkout)/i.test(name)
      ) {
        hasBusinessLike = true;
      }
    }
    if (ts.isCallExpression(node)) {
      const cal = node.expression;
      const name =
        ts.isIdentifier(cal)
          ? cal.text
          : ts.isPropertyAccessExpression(cal) && ts.isIdentifier(cal.name)
            ? cal.name.text
            : undefined;
      if (
        name === "fetch" ||
        name === "axios" ||
        name === "get" ||
        name === "post" ||
        name === "put" ||
        name === "delete" ||
        name === "query" ||
        name === "mutate"
      ) {
        hasFetch = true;
      }
      if (
        name &&
        /^(validate|calculate|compute|authorize|price|checkout|invoice)/i.test(
          name,
        )
      ) {
        hasBusinessLike = true;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  if (hasJsx) {
    signals.push({
      responsibility: "presentation",
      weight: 3,
      evidence: "ast_jsx_present",
      source: "ast",
    });
  }
  if (hasFetch) {
    signals.push({
      responsibility: "data_access",
      weight: 4,
      evidence: "ast_network_or_data_call",
      source: "ast",
    });
  }
  if (hasBusinessLike) {
    signals.push({
      responsibility: "business_logic",
      weight: 4,
      evidence: "ast_business_named_symbol",
      source: "ast",
    });
  }

  return signals;
}

function importSignals(
  filePath: string,
  graph: UnderstandingGraph,
): Signal[] {
  const signals: Signal[] = [];
  const imports = graph.symbolImports.filter((s) => s.fromFile === filePath);
  for (const imp of imports) {
    const pkg = imp.externalPackage ?? "";
    if (
      pkg === "react" ||
      pkg.startsWith("react-") ||
      pkg === "next" ||
      pkg.startsWith("next/")
    ) {
      signals.push({
        responsibility: "presentation",
        weight: 2,
        evidence: `imports_ui_framework:${pkg || "react"}`,
        source: "import",
      });
    }
    if (
      /zod|yup|joi|class-validator/.test(pkg) ||
      /validate/i.test(imp.localName)
    ) {
      signals.push({
        responsibility: "business_logic",
        weight: 2,
        evidence: `imports_validation:${imp.localName}`,
        source: "import",
      });
    }
  }
  return signals;
}

function scoreToAssignment(
  filePath: string,
  signals: Signal[],
): OwnershipAssignment {
  if (signals.length === 0) {
    return {
      filePath,
      responsibilities: ["unknown"],
      primary: "unknown",
      confidence: 0,
      grade: "unknown",
      evidence: [],
      uncertainty: ["no_path_or_ast_signals"],
    };
  }

  const scores = new Map<Responsibility, number>();
  const evidence: string[] = [];
  const sources = new Set<string>();
  for (const s of signals) {
    scores.set(s.responsibility, (scores.get(s.responsibility) ?? 0) + s.weight);
    evidence.push(s.evidence);
    sources.add(s.source);
  }

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const primary = ranked[0]![0];
  const topScore = ranked[0]![1];
  const second = ranked[1]?.[1] ?? 0;
  const responsibilities = ranked
    .filter(([, w]) => w >= Math.max(2, topScore * 0.4))
    .map(([r]) => r);

  const uncertainty: string[] = [];
  let confidence = 40 + topScore * 8;
  let grade: OwnershipAssignment["grade"] = "qualified";

  if (second > 0 && second >= topScore * 0.75) {
    uncertainty.push("competing_responsibilities");
    confidence -= 20;
  }
  if (!sources.has("ast") && sources.has("path")) {
    uncertainty.push("path_heuristic_only");
    confidence -= 15;
    grade = "qualified";
  }
  if (sources.has("ast") && sources.has("path")) {
    confidence += 15;
    grade = "proven";
  }
  if (primary === "unknown") {
    grade = "unknown";
    confidence = 0;
  }

  confidence = Math.max(0, Math.min(95, confidence));
  if (confidence < 40) {
    grade = grade === "proven" ? "qualified" : confidence < 20 ? "unknown" : grade;
  }
  if (confidence < 25 && primary !== "unknown") {
    uncertainty.push("low_confidence_primary");
  }

  return {
    filePath,
    responsibilities:
      responsibilities.length > 0 ? responsibilities : [primary],
    primary: confidence < 25 ? "unknown" : primary,
    confidence: confidence < 25 ? Math.min(confidence, 20) : confidence,
    grade: confidence < 25 ? "unknown" : grade,
    evidence: [...new Set(evidence)].slice(0, 12),
    uncertainty,
  };
}

/**
 * Infer ownership/responsibility per file with Evidence + confidence.
 * Path heuristics alone never claim proven without AST corroboration.
 */
export function inferOwnership(
  files: ParsedFile[],
  structural: StructuralModel,
  graph: UnderstandingGraph,
  extraPaths: string[] = [],
): OwnershipAssignment[] {
  const byPath = new Map<string, ParsedFile>();
  for (const f of files) byPath.set(f.filePath, f);

  const allPaths = new Set([
    ...files.map((f) => f.filePath),
    ...extraPaths,
  ]);

  const out: OwnershipAssignment[] = [];
  for (const filePath of [...allPaths].sort()) {
    const signals: Signal[] = [
      ...pathSignals(filePath),
      ...importSignals(filePath, graph),
    ];

    const layer = graph.layers[filePath] ?? inferModuleLayer(filePath);
    const fromLayer = layerToResponsibility(layer);
    if (fromLayer && fromLayer !== "unknown") {
      signals.push({
        responsibility: fromLayer,
        weight: 1,
        evidence: `layer_tag:${layer}`,
        source: "path",
      });
    }

    const parsed = byPath.get(filePath);
    if (parsed) {
      signals.push(...astSignals(parsed, structural));
    }

    out.push(scoreToAssignment(filePath, signals));
  }
  return out;
}
