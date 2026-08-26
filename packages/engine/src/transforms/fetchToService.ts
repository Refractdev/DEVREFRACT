import ts from "typescript";
import type { DetectorCandidate, FileMap } from "../types.js";
import {
  collectFreeRefs,
  paramTypeAnnotation,
} from "../parsing/freeVars.js";
import { unifiedDiff } from "./diff.js";
import { relativeImportPath, uniqueUnusedPath } from "./paths.js";
import { isHttpClientCall } from "./ast/http.js";
import type { MultiFileTransformResult } from "./types.js";

const GENERIC_SEGMENTS = new Set([
  "api",
  "v1",
  "v2",
  "v3",
  "index",
  "data",
  "src",
]);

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

function pascalResourceFromUrl(
  urlArg: ts.Expression,
  sourceFile: ts.SourceFile,
): string | undefined {
  const text = urlArg.getText(sourceFile);
  const matches = text.match(/\/[A-Za-z][A-Za-z0-9_-]*/g);
  if (!matches) return undefined;
  const segs = matches
    .map((s) => s.slice(1))
    .filter((s) => !GENERIC_SEGMENTS.has(s.toLowerCase()));
  const last = segs[segs.length - 1];
  if (!last) return undefined;
  return last
    .split(/[-_]/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

function serviceFunctionName(
  componentName: string,
  urlArg: ts.Expression,
  sourceFile: ts.SourceFile,
  line: number,
): string {
  const resource = pascalResourceFromUrl(urlArg, sourceFile);
  if (resource) return `fetch${componentName}${resource}`;
  return `fetch${componentName}L${line}`;
}

/**
 * Extract fetch/axios into a sibling service module.
 * - Effect-local (preferred when effectStartLine set)
 * - Or call-site at candidate.startLine (handler/render) when URL/init are simple
 * Does not invent business logic — moves the call expression as-is.
 * Only real free values become params (never JSON / stringify / object keys).
 * One export name per call (resource or line suffix).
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

  const callLine =
    sourceFile.getLineAndCharacterOfPosition(httpCall.getStart(sourceFile))
      .line + 1;

  const dir = candidate.filePath
    .replace(/\\/g, "/")
    .split("/")
    .slice(0, -1)
    .join("/");
  const serviceName = serviceFunctionName(
    info.componentName,
    urlArg,
    sourceFile,
    callLine,
  );
  const preferred = `${dir}/services/${info.componentName}Api.ts`;
  const servicePath = uniqueUnusedPath(files, preferred);

  const calleeText = httpCall.expression.getText(sourceFile);
  const urlText = urlArg.getText(sourceFile);
  const initText = initArg ? `, ${initArg.getText(sourceFile)}` : "";

  const freeIds = new Set<string>();
  for (const id of collectFreeRefs(urlArg)) freeIds.add(id);
  if (initArg) {
    for (const id of collectFreeRefs(initArg)) freeIds.add(id);
  }

  const params = [...freeIds].sort();
  const callPos = httpCall.getStart(sourceFile);
  const typedParams = params.map(
    (p) => `${p}: ${paramTypeAnnotation(sourceFile, p, callPos)}`,
  );
  const needsAxios = calleeText.startsWith("axios");
  const axiosImport = needsAxios ? `import axios from "axios";\n` : "";
  const serviceContent = `/** Extracted by Refract — service boundary */
${axiosImport}export async function ${serviceName}(${typedParams.join(", ")}): ${callReturnType(httpCall)} {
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
