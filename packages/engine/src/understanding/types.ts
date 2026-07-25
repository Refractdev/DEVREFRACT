/**
 * Understanding Layer types (Phase A).
 * Every structural claim carries grade + confidence — never fake intelligence.
 */

import type { EvidenceGrade } from "@devrefract/shared";
import type { CodeGraph, ModuleLayer } from "../graph/index.js";

export type Responsibility =
  | "presentation"
  | "business_logic"
  | "data_access"
  | "utility"
  | "configuration"
  | "domain"
  | "unknown";

export type UnderstandingConfidence = number; // 0–100

/** One graded understanding claim */
export interface UnderstandingClaim {
  claimKey: string;
  grade: EvidenceGrade;
  confidence: UnderstandingConfidence;
  note?: string;
  sources: Array<{ kind: string; detail: string }>;
}

export interface RepoFileEntry {
  path: string;
  language: "typescript" | "javascript" | "json" | "other";
  extension: string;
  /** Approximate line count when source is present */
  lineCount?: number;
}

export interface LanguageStat {
  language: string;
  fileCount: number;
}

export interface FrameworkDetection {
  id: string;
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
  evidence: string[];
}

export interface EntryPoint {
  path: string;
  kind: "app" | "page" | "main" | "index" | "unknown";
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
  evidence: string[];
}

export interface DependencyManifest {
  /** Present when package.json was in FileMap */
  present: boolean;
  name?: string;
  dependencies: string[];
  devDependencies: string[];
  peerDependencies: string[];
  scripts: string[];
  grade: EvidenceGrade;
  confidence: UnderstandingConfidence;
  note?: string;
}

export interface RepositoryMap {
  files: RepoFileEntry[];
  directories: string[];
  languages: LanguageStat[];
  frameworks: FrameworkDetection[];
  entryPoints: EntryPoint[];
  configFiles: string[];
  /** Important modules: high fan-in / entry-adjacent */
  importantModules: Array<{
    path: string;
    reason: string;
    confidence: UnderstandingConfidence;
    grade: EvidenceGrade;
  }>;
  dependencies: DependencyManifest;
  claims: UnderstandingClaim[];
}

export interface ModuleExport {
  name: string;
  filePath: string;
  kind: "named" | "default" | "re_export";
  /** Symbol appears to be a React component / hook (AST heuristic) */
  role?: "component" | "hook" | "other";
}

export interface SymbolImport {
  fromFile: string;
  localName: string;
  importedName: string;
  resolvedPath?: string;
  externalPackage?: string;
  grade: EvidenceGrade;
}

export interface UnderstandingEdge {
  kind:
    | "imports"
    | "exports"
    | "calls"
    | "uses_hook"
    | "component_uses"
    | "re_exports";
  fromFile: string;
  to: string;
  /** Resolved in-repo module path when known */
  toFile?: string;
  toSymbol?: string;
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
}

export interface UnderstandingGraph {
  /** Legacy detector-compatible graph */
  codeGraph: CodeGraph;
  modules: string[];
  edges: UnderstandingEdge[];
  exports: ModuleExport[];
  symbolImports: SymbolImport[];
  /** path → importers (in-repo only) */
  importedBy: Record<string, string[]>;
  layers: Record<string, ModuleLayer>;
}

export interface OwnershipAssignment {
  filePath: string;
  responsibilities: Responsibility[];
  primary: Responsibility;
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
  evidence: string[];
  uncertainty: string[];
}

export interface DomainArea {
  id: string;
  name: string;
  rootPath: string;
  files: string[];
  responsibilities: Responsibility[];
  /** True when multiple distinct product responsibilities coexist */
  mixed: boolean;
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
  evidence: string[];
  note?: string;
  uncertainty: string[];
}

export interface UnderstandingSummary {
  moduleCount: number;
  domainCount: number;
  edgeCount: number;
  ownershipKnownRatio: number;
  /** Honest limits of this analysis */
  unknowns: string[];
}

export interface RepositoryUnderstanding {
  repositoryMap: RepositoryMap;
  graph: UnderstandingGraph;
  ownership: OwnershipAssignment[];
  domains: DomainArea[];
  claims: UnderstandingClaim[];
  summary: UnderstandingSummary;
}

/** Blast radius for a file (Phase A exit: multi-import files get non-empty sets). */
export interface BlastRadius {
  filePath: string;
  /** Direct importers + importees (in-repo) */
  direct: string[];
  /** Transitive closure (capped) */
  transitive: string[];
  confidence: UnderstandingConfidence;
  grade: EvidenceGrade;
}
