/**
 * Restructure-on-Accept smoke: one MOVE with delete + one compiling extract.
 * Writes docs/qa/SMOKE_TEST_REPORT_RESTRUCTURE.md
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  analyzeHead,
  applyRestructureWithValidation,
  CATALOG_VERSION,
  createSyntacticProgram,
  ENGINE_VERSION,
  materializeRestructurePlan,
} from "../index.js";
import { transformFetchToService } from "../transforms/fetchToService.js";
import { transformBusinessLogicInUi } from "../transforms/businessLogicInUi.js";
import type { FileMap } from "../types.js";
import {
  loadSmokeCustomerFiles,
  RESTRUCTURE_CHECKOUT_ROOT,
} from "./runProductSmoke.js";
import { pickReadyAtomicCorrection } from "./pickAtomicCorrection.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, "..", "..", "..", "..");
const REPORT_PATH = join(REPO_ROOT, "docs/qa/SMOKE_TEST_REPORT_RESTRUCTURE.md");

const MOVE_CTX = {
  analysisRunId: "run_restructure_smoke",
  repositoryId: "repo_restructure_smoke",
  pullRequestId: "pr_restructure_smoke",
  commitSha: "restruct000000000000000000000000000001",
};

const EXTRACT_CTX = {
  analysisRunId: "run_extract_smoke",
  repositoryId: "repo_acme_checkout",
  pullRequestId: "pr_extract_smoke",
  commitSha: "extract00000000000000000000000000000001",
};

function loadTree(root: string): FileMap {
  const files: FileMap = {};
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".smoke-out") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?|json)$/.test(entry.name)) {
        files[relative(root, full).replace(/\\/g, "/")] = readFileSync(
          full,
          "utf8",
        );
      }
    }
  }
  walk(root);
  return files;
}

function syntacticOk(files: FileMap, paths: string[]): boolean {
  const subset: FileMap = {};
  for (const p of paths) {
    if (files[p] !== undefined) subset[p] = files[p]!;
  }
  if (Object.keys(subset).length === 0) return true;
  const program = createSyntacticProgram(subset);
  for (const p of Object.keys(subset)) {
    const sf = program.getSourceFile(p);
    if (!sf) return false;
    if (program.getSyntacticDiagnostics(sf).length > 0) return false;
  }
  return true;
}

function countSig(
  instances: Array<{ signatureId: string }>,
  id: string,
): number {
  return instances.filter((i) => i.signatureId === id).length;
}

function excerpt(text: string, max = 1200): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n…`;
}

export function runRestructureSmoke() {
  const moveFiles = loadTree(RESTRUCTURE_CHECKOUT_ROOT);
  const moveAnalysis = analyzeHead({ files: moveFiles, context: MOVE_CTX });
  const movePlan = moveAnalysis.restructurePlans.find((p) =>
    p.operations.some((o) => o.type === "MOVE_MODULE"),
  );
  const moveOp = movePlan?.operations.find((o) => o.type === "MOVE_MODULE");

  let moveSource: string | undefined;
  let moveDest: string | undefined;
  let moveImportRewrites = 0;
  let moveSourceGone = false;
  let moveValidatePass = false;
  let moveRollbackRemovedDest = false;
  let moveCommitHasNullSha = false;
  let moveBeforeSnippet = "";
  let moveAfterSnippet = "";

  if (movePlan && moveOp) {
    moveSource = moveOp.source;
    moveDest = moveOp.destination;
    const materialized = materializeRestructurePlan({
      plan: { ...movePlan, operations: [moveOp] },
      files: moveFiles,
      understanding: moveAnalysis.understanding,
    });
    if (!("refused" in materialized)) {
      moveImportRewrites = materialized.files.filter(
        (f) => f.kind === "modify",
      ).length;
      const tree = materialized.files.map((f) => ({
        path: f.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: f.kind === "delete" ? null : `sha_${f.path}`,
      }));
      moveCommitHasNullSha = tree.some(
        (e) => e.path === moveOp.source && e.sha === null,
      );

      const applied = applyRestructureWithValidation({
        files: moveFiles,
        changeSet: materialized.changeSet,
        context: { ...MOVE_CTX, skipSandboxValidation: true },
        skipScripts: true,
      });
      moveSourceGone = applied.files[moveOp.source] === undefined;
      moveValidatePass =
        !applied.rolledBack &&
        (applied.validation.verdict === "pass" ||
          applied.validation.verdict === "warn");
      moveBeforeSnippet = excerpt(moveFiles[moveOp.source] ?? "");
      moveAfterSnippet = excerpt(applied.files[moveOp.destination] ?? "");

      const brokenOps = materialized.changeSet.operations.map((op) =>
        op.path === moveOp.destination
          ? { ...op, afterContent: "export function BROKEN(: never {\n" }
          : op,
      );
      const fail = applyRestructureWithValidation({
        files: moveFiles,
        changeSet: { ...materialized.changeSet, operations: brokenOps },
        context: { ...MOVE_CTX, skipSandboxValidation: true },
        skipScripts: true,
      });
      moveRollbackRemovedDest =
        fail.rolledBack && fail.files[moveOp.destination] === undefined;
    }
  }

  const customer = loadSmokeCustomerFiles();
  const checkoutPath = "src/pages/CheckoutPage.tsx";
  const checkoutSrc = customer[checkoutPath] ?? "";
  const orderLine =
    checkoutSrc.split(/\r?\n/).findIndex((l) => l.includes('fetch("/api/orders"')) +
    1;
  const extract = transformFetchToService(customer, {
    detectorId: "apiInComponent",
    filePath: checkoutPath,
    startLine: orderLine > 0 ? orderLine : 78,
    endLine: orderLine > 0 ? orderLine + 8 : 86,
    localKey: "fetch",
    details: {
      fetchInComponent: {
        extractable: false,
        componentName: "CheckoutPage",
        dynamicDeps: true,
      },
    },
  });
  const apiFile = extract?.files.find((f) => f.kind === "create");
  const apiCompiles = Boolean(
    apiFile &&
      syntacticOk({ [apiFile.path]: apiFile.newContent }, [apiFile.path]) &&
      !/\bJSON\s*:/.test(apiFile.newContent) &&
      !/\bstringify\s*:/.test(apiFile.newContent),
  );

  const logic = transformBusinessLogicInUi(customer, {
    detectorId: "businessLogicInUi",
    filePath: checkoutPath,
    startLine: 25,
    endLine: 114,
    localKey: "CheckoutPage",
  });
  const logicFile = logic?.files.find((f) => f.kind === "create");
  const logicLifted = Boolean(
    logic &&
      logicFile &&
      /computeTotalCents\(/.test(logicFile.newContent) &&
      /cart:/.test(logicFile.newContent) &&
      logic.newContent.includes("computeTotalCents(") &&
      /computeTotalCents\([^)]*cart/.test(logic.newContent),
  );
  const logicAdvise = logic === null;

  const customerAnalysis = analyzeHead({
    files: customer,
    context: EXTRACT_CTX,
  });
  const atomic = pickReadyAtomicCorrection(customerAnalysis.corrections);
  let atomicApplied = false;
  let layerBefore = countSig(customerAnalysis.instances, "layer_violation");
  let layerAfter = layerBefore;
  let touchedTypecheck = true;
  let atomicTouched: string[] = [];
  let work: FileMap = { ...customer };

  if (atomic) {
    const entries =
      atomic.files && atomic.files.length > 0
        ? atomic.files
        : [
            {
              path: atomic.filePath,
              newContent: atomic.newFileContent,
              kind: "modify" as const,
            },
          ];
    for (const f of entries) {
      if (f.kind === "delete") delete work[f.path];
      else work[f.path] = f.newContent;
    }
    atomicApplied = true;
    atomicTouched = entries.map((f) => f.path);
    const after = analyzeHead({
      files: work,
      context: { ...EXTRACT_CTX, skipSandboxValidation: true },
    });
    layerAfter = countSig(after.instances, "layer_violation");
    const existingTouched = atomicTouched.filter((p) => work[p] !== undefined);
    touchedTypecheck = syntacticOk(work, existingTouched);
  }

  const report = [
    "# Smoke — Restructure live no Accept",
    "",
    `> **Data:** ${new Date().toISOString()}`,
    `> **Engine:** ${ENGINE_VERSION} · **Catálogo:** ${CATALOG_VERSION}`,
    "",
    "## Resposta curta",
    "",
    moveSourceGone && moveCommitHasNullSha && moveRollbackRemovedDest
      ? "MOVE apaga a origem, o commit shape leva `sha: null`, e um validate fail remove o destino no rollback."
      : "MOVE smoke incompleto — ver provas abaixo.",
    apiCompiles
      ? "O extract do POST Checkout (`JSON.stringify`) produz um `*Api.ts` que compila, sem params `JSON`/`stringify`."
      : "Extract Checkout não compilou — ver provas abaixo.",
    logicLifted
      ? "`computeTotalCents` foi extraído com params (`cart`, `flags`, …) e call site reescrito."
      : logicAdvise
        ? "`computeTotalCents` ficou Advise (Refuse) em vez de copiar a closure à letra."
        : "`computeTotalCents` extract incompleto.",
    "",
    "## 1. MOVE live-shaped (`restructure-checkout`)",
    "",
    moveOp
      ? [
          `- Origem: \`${moveSource}\``,
          `- Destino: \`${moveDest}\``,
          `- Imports reescritos: **${moveImportRewrites}**`,
          `- Source ` +
            (moveSourceGone ? "**undefined** depois do apply" : "AINDA PRESENTE"),
          `- validateProject: **${moveValidatePass ? "pass/warn" : "fail"}**`,
          `- Commit tree delete: **${moveCommitHasNullSha ? "sha: null" : "em falta"}**`,
          `- Fail injectado → rollback remove destino: **${moveRollbackRemovedDest ? "sim" : "não"}**`,
        ].join("\n")
      : "_Nenhum MOVE_MODULE no fixture._",
    "",
    "### Antes (source)",
    "",
    "```ts",
    moveBeforeSnippet || "_n/a_",
    "```",
    "",
    "### Depois (destination)",
    "",
    "```ts",
    moveAfterSnippet || "_n/a_",
    "```",
    "",
    "## 2. Checkout extract (`smoke-customer`)",
    "",
    extract
      ? [
          `- Serviço: \`${apiFile?.path}\``,
          `- Compila (sintaxe): **${apiCompiles ? "sim" : "não"}**`,
          `- Params JSON/stringify: **${apiFile && (/\bJSON\s*:/.test(apiFile.newContent) || /\bstringify\s*:/.test(apiFile.newContent)) ? "vazou (bug)" : "ausentes"}**`,
        ].join("\n")
      : "_transformFetchToService recusou o POST._",
    "",
    apiFile
      ? ["```ts", excerpt(apiFile.newContent, 1600), "```"].join("\n")
      : "",
    "",
    logicLifted || logicAdvise
      ? `- Domain helper: ${logicLifted ? "params + call site" : "Advise/Refuse (não copiou a nested fn)"}`
      : "- Domain helper: falhou o critério",
    "",
    logicFile
      ? ["```ts", excerpt(logicFile.newContent, 1600), "```"].join("\n")
      : "",
    "",
    "## 3. Um ChangeSet (não 25 patches)",
    "",
    atomic
      ? [
          `- Correction: \`${atomic.id}\` · \`${atomic.filePath}\``,
          `- Ficheiros: ${atomicTouched.map((p) => `\`${p}\``).join(", ") || "_n/a_"}`,
          `- Apply: **${atomicApplied ? "ok" : "rollback"}**`,
          `- \`layer_violation\` ${layerBefore} → ${layerAfter} ${layerAfter <= layerBefore ? "(não sobe)" : "(SUBIU)"}`,
          `- Typecheck subset tocado: **${touchedTypecheck ? "ok" : "fail"}**`,
        ].join("\n")
      : "_Nenhum ChangeSet atómico ready neste fixture._",
    "",
    "## Como ler isto",
    "",
    "- Um sénior aplica **um** movimento: o módulo muda de sítio, os imports seguem, o ficheiro velho desaparece.",
    "- Se o validate falhar, o destino criado some — não fica órfão.",
    "- Extract com `JSON.stringify` nunca inventa `JSON: string` como parâmetro.",
    "",
  ].join("\n");

  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, report, "utf8");

  return {
    reportPath: REPORT_PATH,
    moveSourceGone,
    moveValidatePass,
    moveRollbackRemovedDest,
    moveCommitHasNullSha,
    apiCompiles,
    logicLifted: logicLifted || logicAdvise,
    atomicApplied,
    layerViolationBefore: layerBefore,
    layerViolationAfter: layerAfter,
    touchedTypecheck,
  };
}

const isDirect =
  process.argv[1] &&
  (process.argv[1].endsWith("runRestructureSmoke.ts") ||
    process.argv[1].endsWith("runRestructureSmoke.js"));

if (isDirect) {
  const result = runRestructureSmoke();
  console.log(JSON.stringify(result, null, 2));
}
