import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import { unifiedDiff } from "./diff.js";
import { relativeImportPath, uniqueUnusedPath } from "./paths.js";
import { isHttpClientCall } from "./ast/http.js";
import type { MultiFileTransformResult } from "./types.js";

function callReturnType(node: ts.CallExpression): string {
  if (
    ts.isIdentifier(node.expression) &&
    node.expression.text === "fetch"
  ) {
    return "Promise<Response>";
  }
  return "Promise<unknown>";
}

function isSimpleUrlArg(urlArg: ts.Expression): boolean {
  return (
    ts.isStringLiteral(urlArg) ||
    ts.isNoSubstitutionTemplateLiteral(urlArg) ||
    ts.isTemplateExpression(urlArg) ||
    ts.isIdentifier(urlArg)
  );
}

function isSimpleInitArg(initArg: ts.Expression | undefined): boolean {
  if (!initArg) return true;
  return ts.isObjectLiteralExpression(initArg) || ts.isIdentifier(initArg);
}

/**
 * Extract fetch/axios into a sibling service module.
 * - Effect-local (preferred when effectStartLine set)
 * - Or call-site at candidate.startLine (handler/render) when URL/init are simple
 * Does not invent business logic — moves the call expression as-is.
 * dynamicDeps does not block service extract (only same-file hook extract).
 */
export function transformFetchToService(
  files: FileMap,
  candidate: DetectorCandidate,
): MultiFileTransformResult | null {
  const info = candidate.details?.fetchInComponent;
  if (!info?.componentName) return null;

  const source = files[candidate.filePath];
  if (source === undefined) return null;

  const sourceFile = ts.createSourceFile(
    candidate.filePath,
    source,
    ts.ScriptTarget.ES2022,
    true,
    candidate.filePath.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  let httpCall: ts.CallExpression | undefined;

  if (info.effectStartLine) {
    let effectCall: ts.CallExpression | undefined;
    const findEffect = (node: ts.Node) => {
      if (effectCall) return;
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        (node.expression.text === "useEffect" ||
          node.expression.text === "useLayoutEffect")
      ) {
        const line =
          sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
            .line + 1;
        if (line === info.effectStartLine) {
          effectCall = node;
          return;
        }
      }
      ts.forEachChild(node, findEffect);
    };
    findEffect(sourceFile);
    if (effectCall) {
      const findHttp = (node: ts.Node) => {
        if (httpCall) return;
        if (ts.isCallExpression(node) && isHttpClientCall(node)) {
          httpCall = node;
          return;
        }
        ts.forEachChild(node, findHttp);
      };
      findHttp(effectCall);
    }
  }

  // Fallback: HTTP call at candidate start line (render/handler fetch)
  if (!httpCall) {
    const findAtLine = (node: ts.Node) => {
      if (httpCall) return;
      if (ts.isCallExpression(node) && isHttpClientCall(node)) {
        const line =
          sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
            .line + 1;
        if (line === candidate.startLine) {
          httpCall = node;
          return;
        }
      }
      ts.forEachChild(node, findAtLine);
    };
    findAtLine(sourceFile);
  }

  if (!httpCall || httpCall.arguments.length === 0) return null;

  const urlArg = httpCall.arguments[0]!;
  if (!isSimpleUrlArg(urlArg)) return null;
  const initArg = httpCall.arguments[1];
  if (!isSimpleInitArg(initArg)) return null;

  const dir = candidate.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");
  const serviceName = `fetch${info.componentName}Data`;
  const preferred = `${dir}/services/${info.componentName}Api.ts`;
  const servicePath = uniqueUnusedPath(files, preferred);

  const calleeText = httpCall.expression.getText(sourceFile);
  const urlText = urlArg.getText(sourceFile);
  const initText = initArg ? `, ${initArg.getText(sourceFile)}` : "";

  const freeIds = new Set<string>();
  const collectIds = (node: ts.Node) => {
    if (ts.isIdentifier(node)) freeIds.add(node.text);
    ts.forEachChild(node, collectIds);
  };
  collectIds(urlArg);
  if (initArg) collectIds(initArg);

  for (const g of [
    "fetch",
    "axios",
    "undefined",
    "null",
    "true",
    "false",
  ]) {
    freeIds.delete(g);
  }

  const params = [...freeIds].sort();
  const needsAxios = calleeText.startsWith("axios");
  const axiosImport = needsAxios ? `import axios from "axios";\n` : "";
  const serviceContent = `/** Extracted by Refract — service boundary */
${axiosImport}export async function ${serviceName}(${params
    .map((p) => `${p}: string`)
    .join(", ")}): ${callReturnType(httpCall)} {
  return ${calleeText}(${urlText}${initText});
}
`;

  const importSpec = relativeImportPath(candidate.filePath, servicePath);
  const importLine = `import { ${serviceName} } from "${importSpec}";\n`;

  const callReplacement = `${serviceName}(${params.join(", ")})`;
  let withImport = source;
  if (!source.includes(`{ ${serviceName} }`)) {
    withImport = importLine + source;
  }
  const shift = withImport.length - source.length;
  const finalComponent =
    withImport.slice(0, httpCall.getStart(sourceFile) + shift) +
    callReplacement +
    withImport.slice(httpCall.getEnd() + shift);

  const patches = [
    unifiedDiff(servicePath, "", serviceContent),
    unifiedDiff(candidate.filePath, source, finalComponent),
  ].join("\n");

  return {
    kind: "extract_service_boundary",
    primaryPath: candidate.filePath,
    newContent: finalComponent,
    patchUnified: patches,
    files: [
      {
        path: servicePath,
        newContent: serviceContent,
        kind: "create",
      },
      {
        path: candidate.filePath,
        newContent: finalComponent,
        previousContent: source,
        kind: "modify",
      },
    ],
    summary: `Extract ${calleeText} from ${info.componentName} into ${servicePath}`,
  };
}
