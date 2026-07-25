import type { FileMap } from "../types.js";
import type { CodeGraph } from "../graph/index.js";
import type {
  DependencyManifest,
  EntryPoint,
  FrameworkDetection,
  LanguageStat,
  RepoFileEntry,
  RepositoryMap,
  UnderstandingClaim,
} from "./types.js";

const CODE_EXT = /\.(tsx?|jsx?)$/;
const CONFIG_NAMES = new Set([
  "package.json",
  "tsconfig.json",
  "jsconfig.json",
  "next.config.js",
  "next.config.mjs",
  "next.config.ts",
  "vite.config.ts",
  "vite.config.js",
  "vite.config.mjs",
  "webpack.config.js",
  "remix.config.js",
  ".eslintrc.json",
  "eslint.config.js",
  "eslint.config.mjs",
  "biome.json",
]);

function languageOf(path: string): RepoFileEntry["language"] {
  if (/\.tsx?$/.test(path)) return "typescript";
  if (/\.jsx?$/.test(path)) return "javascript";
  if (/\.json$/.test(path)) return "json";
  return "other";
}

function extensionOf(path: string): string {
  const i = path.lastIndexOf(".");
  return i >= 0 ? path.slice(i) : "";
}

function dirOf(path: string): string | undefined {
  const i = path.lastIndexOf("/");
  return i > 0 ? path.slice(0, i) : undefined;
}

function collectDirectories(paths: string[]): string[] {
  const dirs = new Set<string>();
  for (const p of paths) {
    let d = dirOf(p);
    while (d) {
      dirs.add(d);
      d = dirOf(d);
    }
  }
  return [...dirs].sort();
}

function parsePackageJson(raw: string | undefined): DependencyManifest {
  if (!raw) {
    return {
      present: false,
      dependencies: [],
      devDependencies: [],
      peerDependencies: [],
      scripts: [],
      grade: "unknown",
      confidence: 0,
      note: "package.json not present in FileMap — dependency manifest unknown",
    };
  }
  try {
    const pkg = JSON.parse(raw) as {
      name?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    return {
      present: true,
      name: pkg.name,
      dependencies: Object.keys(pkg.dependencies ?? {}).sort(),
      devDependencies: Object.keys(pkg.devDependencies ?? {}).sort(),
      peerDependencies: Object.keys(pkg.peerDependencies ?? {}).sort(),
      scripts: Object.keys(pkg.scripts ?? {}).sort(),
      grade: "proven",
      confidence: 100,
      note: "Parsed package.json from FileMap",
    };
  } catch {
    return {
      present: true,
      dependencies: [],
      devDependencies: [],
      peerDependencies: [],
      scripts: [],
      grade: "contradicted",
      confidence: 0,
      note: "package.json present but unparseable",
    };
  }
}

function detectFrameworks(
  files: FileMap,
  deps: DependencyManifest,
  codePaths: string[],
): FrameworkDetection[] {
  const out: FrameworkDetection[] = [];
  const allDeps = new Set([
    ...deps.dependencies,
    ...deps.devDependencies,
    ...deps.peerDependencies,
  ]);

  const hasNextConfig = Object.keys(files).some((p) =>
    /(^|\/)next\.config\.(js|mjs|ts)$/.test(p),
  );
  if (allDeps.has("next") || hasNextConfig) {
    const evidence: string[] = [];
    if (allDeps.has("next")) evidence.push("dependency:next");
    if (hasNextConfig) evidence.push("config:next.config");
    out.push({
      id: "next",
      confidence: allDeps.has("next") ? 98 : 70,
      grade: allDeps.has("next") ? "proven" : "qualified",
      evidence,
    });
  }

  if (allDeps.has("react") || allDeps.has("react-dom")) {
    out.push({
      id: "react",
      confidence: 98,
      grade: "proven",
      evidence: allDeps.has("react")
        ? ["dependency:react"]
        : ["dependency:react-dom"],
    });
  } else if (codePaths.some((p) => /\.tsx$/.test(p))) {
    out.push({
      id: "react",
      confidence: 55,
      grade: "qualified",
      evidence: ["tsx_files_present_without_package_json_react"],
    });
  }

  if (allDeps.has("vite") || Object.keys(files).some((p) => /vite\.config\./.test(p))) {
    out.push({
      id: "vite",
      confidence: allDeps.has("vite") ? 95 : 65,
      grade: allDeps.has("vite") ? "proven" : "qualified",
      evidence: allDeps.has("vite") ? ["dependency:vite"] : ["config:vite"],
    });
  }

  if (allDeps.has("@remix-run/react") || allDeps.has("remix")) {
    out.push({
      id: "remix",
      confidence: 95,
      grade: "proven",
      evidence: ["dependency:remix"],
    });
  }

  return out;
}

function detectEntryPoints(codePaths: string[]): EntryPoint[] {
  const out: EntryPoint[] = [];
  for (const path of codePaths) {
    const base = path.split("/").pop() ?? path;
    const lower = path.toLowerCase();

    if (
      /(^|\/)app\.(tsx?|jsx?)$/.test(lower) ||
      /(^|\/)main\.(tsx?|jsx?)$/.test(lower) ||
      /(^|\/)index\.(tsx?|jsx?)$/.test(lower)
    ) {
      const kind = base.startsWith("app.")
        ? "app"
        : base.startsWith("main.")
          ? "main"
          : "index";
      out.push({
        path,
        kind,
        confidence: 80,
        grade: "qualified",
        evidence: [`filename_heuristic:${base}`],
      });
    } else if (
      /(^|\/)(pages|app)\/.+/.test(lower) &&
      !lower.includes("/_") &&
      !lower.includes("/components/")
    ) {
      out.push({
        path,
        kind: "page",
        confidence: 65,
        grade: "qualified",
        evidence: ["path_under_pages_or_app_router"],
      });
    }
  }
  return out;
}

function importantModules(
  codeGraph: CodeGraph,
  entryPaths: Set<string>,
): RepositoryMap["importantModules"] {
  const fanIn = new Map<string, number>();
  for (const e of codeGraph.edges) {
    if (e.kind !== "imports") continue;
    if (!codeGraph.modules.includes(e.to)) continue;
    fanIn.set(e.to, (fanIn.get(e.to) ?? 0) + 1);
  }

  const out: RepositoryMap["importantModules"] = [];
  for (const [path, count] of fanIn) {
    if (count >= 2) {
      out.push({
        path,
        reason: `imported_by_${count}_modules`,
        confidence: Math.min(90, 50 + count * 10),
        grade: "qualified",
      });
    }
  }
  for (const path of entryPaths) {
    if (!out.some((m) => m.path === path)) {
      out.push({
        path,
        reason: "entry_point",
        confidence: 70,
        grade: "qualified",
      });
    }
  }
  return out.sort((a, b) => b.confidence - a.confidence || a.path.localeCompare(b.path));
}

/**
 * Build repository map from the raw FileMap (includes non-TS config when present).
 */
export function buildRepositoryMap(
  files: FileMap,
  codeGraph: CodeGraph,
): RepositoryMap {
  const allPaths = Object.keys(files).sort();
  const codePaths = allPaths.filter((p) => CODE_EXT.test(p) && !p.includes("node_modules/"));
  const configFiles = allPaths.filter((p) => {
    const base = p.split("/").pop() ?? p;
    return CONFIG_NAMES.has(base) || /^tsconfig\..+\.json$/.test(base);
  });

  const fileEntries: RepoFileEntry[] = allPaths.map((path) => {
    const text = files[path];
    return {
      path,
      language: languageOf(path),
      extension: extensionOf(path),
      lineCount:
        text !== undefined ? text.split(/\r?\n/).length : undefined,
    };
  });

  const langCounts = new Map<string, number>();
  for (const f of fileEntries) {
    langCounts.set(f.language, (langCounts.get(f.language) ?? 0) + 1);
  }
  const languages: LanguageStat[] = [...langCounts.entries()]
    .map(([language, fileCount]) => ({ language, fileCount }))
    .sort((a, b) => b.fileCount - a.fileCount);

  const pkgPath =
    allPaths.find((p) => p === "package.json" || p.endsWith("/package.json")) ??
    undefined;
  const dependencies = parsePackageJson(pkgPath ? files[pkgPath] : undefined);
  const frameworks = detectFrameworks(files, dependencies, codePaths);
  const entryPoints = detectEntryPoints(codePaths);
  const important = importantModules(
    codeGraph,
    new Set(entryPoints.map((e) => e.path)),
  );

  const claims: UnderstandingClaim[] = [
    {
      claimKey: "repository_file_inventory",
      grade: "proven",
      confidence: 100,
      note: `${allPaths.length} paths in FileMap (${codePaths.length} code)`,
      sources: [{ kind: "filemap", detail: "keys of analysis FileMap" }],
    },
    {
      claimKey: "dependency_manifest",
      grade: dependencies.grade,
      confidence: dependencies.confidence,
      note: dependencies.note,
      sources: pkgPath
        ? [{ kind: "config", detail: pkgPath }]
        : [{ kind: "absence", detail: "package.json missing from FileMap" }],
    },
  ];

  if (frameworks.length === 0) {
    claims.push({
      claimKey: "frameworks",
      grade: "unknown",
      confidence: 0,
      note: "No framework signals with sufficient evidence",
      sources: [{ kind: "absence", detail: "no react/next/vite markers" }],
    });
  }

  return {
    files: fileEntries,
    directories: collectDirectories(allPaths),
    languages,
    frameworks,
    entryPoints,
    configFiles,
    importantModules: important,
    dependencies,
    claims,
  };
}
