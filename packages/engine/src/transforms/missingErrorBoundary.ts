import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { createTsSourceFile } from "./ast/source.js";
import { relativeImportPath, uniqueUnusedPath } from "./paths.js";
import type { MultiFileTransformResult } from "./types.js";

const BOUNDARY_COMPONENT = `import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };

export class ErrorBoundary extends Component<Props, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    void error;
    void info;
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
`;

function hasErrorBoundaryImport(source: string): boolean {
  return /import\s*\{[^}]*\bErrorBoundary\b/.test(source);
}

function wrapReturn(expr: ts.Expression, sourceFile: ts.SourceFile): string {
  if (ts.isParenthesizedExpression(expr)) {
    const inner = expr.expression.getText(sourceFile);
    return `return (\n    <ErrorBoundary>\n      ${inner}\n    </ErrorBoundary>\n  );`;
  }
  const text = expr.getText(sourceFile);
  return `return <ErrorBoundary>${text}</ErrorBoundary>;`;
}

function withBoundaryImport(
  source: string,
  next: string,
  importLine: string,
): string {
  if (hasErrorBoundaryImport(source)) return next;
  return importLine + next;
}

/**
 * Wrap App export with a minimal ErrorBoundary scaffold.
 * Wraps the inner of `return ( … )` and always adds a real named import.
 */
export function transformMissingErrorBoundary(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | null {
  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = createTsSourceFile(candidate.filePath, source);
  if (/ErrorBoundary/i.test(source) && hasErrorBoundaryImport(source)) {
    return null;
  }
  if (/export class ErrorBoundary/.test(source)) return null;

  let appFn: ts.FunctionLikeDeclaration | undefined;
  const visit = (node: ts.Node) => {
    if (appFn) return;
    const consider = (name: string, fn: ts.FunctionLikeDeclaration) => {
      if (name === "App") appFn = fn;
    };
    if (ts.isFunctionDeclaration(node) && node.name) {
      consider(node.name.text, node);
    } else if (
      (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) &&
      ts.isVariableDeclaration(node.parent) &&
      ts.isIdentifier(node.parent.name)
    ) {
      consider(node.parent.name.text, node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!appFn?.body) return null;

  const dir = candidate.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");
  const preferred = `${dir}/ErrorBoundary.tsx`;
  const boundaryPath = uniqueUnusedPath(files, preferred);
  const importSpec = relativeImportPath(candidate.filePath, boundaryPath);
  const importLine = `import { ErrorBoundary } from "${importSpec}";\n`;

  const body = appFn.body;
  if (!ts.isBlock(body)) {
    const expr = body.getText(sourceFile);
    const bodyStart = body.getStart(sourceFile);
    const wrapped =
      source.slice(0, bodyStart) +
      `(<ErrorBoundary>${expr}</ErrorBoundary>)` +
      source.slice(body.getEnd());
    const next = withBoundaryImport(source, wrapped, importLine);
    const patches = [
      unifiedDiff(boundaryPath, "", BOUNDARY_COMPONENT),
      unifiedDiff(candidate.filePath, source, next),
    ].join("\n");
    return {
      kind: "multi_file_correct",
      primaryPath: candidate.filePath,
      newContent: next,
      patchUnified: patches,
      files: [
        { path: boundaryPath, newContent: BOUNDARY_COMPONENT, kind: "create" },
        {
          path: candidate.filePath,
          newContent: next,
          previousContent: source,
          kind: "modify",
        },
      ],
      summary: `Add ErrorBoundary scaffold and wrap App`,
    };
  }

  let returnStmt: ts.ReturnStatement | undefined;
  for (const stmt of body.statements) {
    if (ts.isReturnStatement(stmt) && stmt.expression) {
      returnStmt = stmt;
      break;
    }
  }
  if (!returnStmt?.expression) return null;

  const replacement = wrapReturn(returnStmt.expression, sourceFile);
  const wrapped =
    source.slice(0, returnStmt.getStart(sourceFile)) +
    replacement +
    source.slice(returnStmt.getEnd());
  const next = withBoundaryImport(source, wrapped, importLine);

  const patches = [
    unifiedDiff(boundaryPath, "", BOUNDARY_COMPONENT),
    unifiedDiff(candidate.filePath, source, next),
  ].join("\n");

  return {
    kind: "multi_file_correct",
    primaryPath: candidate.filePath,
    newContent: next,
    patchUnified: patches,
    files: [
      { path: boundaryPath, newContent: BOUNDARY_COMPONENT, kind: "create" },
      {
        path: candidate.filePath,
        newContent: next,
        previousContent: source,
        kind: "modify",
      },
    ],
    summary: `Add ErrorBoundary scaffold and wrap App return`,
  };
}
