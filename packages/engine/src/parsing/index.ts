import ts from "typescript";
import { recordParseFileMap } from "../perf/counters.js";
import type { FileMap } from "../types.js";

const TS_EXT = /\.(tsx?|jsx?)$/;

export interface ParsedFile {
  filePath: string;
  sourceFile: ts.SourceFile;
}

export interface ParseResult {
  files: ParsedFile[];
  program: ts.Program;
}

function isInScopePath(path: string): boolean {
  return TS_EXT.test(path) && !path.includes("node_modules/");
}

/**
 * Build a TypeScript Program over an in-memory file map.
 * Out-of-scope files are skipped quietly.
 */
export function parseFileMap(files: FileMap): ParseResult {
  recordParseFileMap();
  const inScope = Object.keys(files)
    .filter(isInScopePath)
    .sort();

  const normalized: FileMap = {};
  for (const path of inScope) {
    normalized[path] = files[path]!;
  }

  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    jsx: ts.JsxEmit.ReactJSX,
    allowJs: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
    strict: false,
  };

  const host: ts.CompilerHost = {
    getSourceFile(fileName, languageVersion) {
      const text = normalized[fileName];
      if (text === undefined) {
        return undefined;
      }
      return ts.createSourceFile(
        fileName,
        text,
        languageVersion,
        true,
        fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      );
    },
    getDefaultLibFileName: () => "lib.d.ts",
    writeFile: () => undefined,
    getCurrentDirectory: () => "/",
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (f) => f in normalized || f === "lib.d.ts",
    readFile: (f) => normalized[f] ?? "",
    directoryExists: () => true,
    getDirectories: () => [],
  };

  const program = ts.createProgram({
    rootNames: inScope,
    options: compilerOptions,
    host,
  });

  const parsed: ParsedFile[] = [];
  for (const path of inScope) {
    const sourceFile = program.getSourceFile(path);
    if (sourceFile) {
      parsed.push({ filePath: path, sourceFile });
    }
  }

  return { files: parsed, program };
}

export function lineOf(sourceFile: ts.SourceFile, pos: number): number {
  return sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
}
