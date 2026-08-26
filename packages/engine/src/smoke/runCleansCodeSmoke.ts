/**
 * Product-promise smoke: does DevRefract actually clean the code?
 * Analyzes fixtures/smoke-customer, applies **one** atomic ChangeSet
 * (restructure / backed extract — never 25 last-write-wins patches),
 * re-analyzes, writes before/after diffs + a markdown report.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  analyzeHead,
  CATALOG_VERSION,
  ENGINE_VERSION,
} from "../index.js";
import type { FileMap } from "../types.js";
import {
  loadSmokeCustomerFiles,
  SMOKE_CUSTOMER_ROOT,
} from "./runProductSmoke.js";
import { pickReadyAtomicCorrection } from "./pickAtomicCorrection.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, "..", "..", "..", "..");
const REPORT_PATH = join(REPO_ROOT, "docs/qa/SMOKE_TEST_REPORT_CLEANS_CODE.md");
const CLEANED_DIR = join(SMOKE_CUSTOMER_ROOT, ".smoke-out", "cleaned");

const CONTEXT = {
  analysisRunId: "run_cleans_code",
  repositoryId: "repo_acme_checkout",
  pullRequestId: "pr_cleans_1",
  commitSha: "cleans00000000000000000000000000000001",
};

function countBySignature(
  instances: Array<{ signatureId: string }>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of instances) {
    out[i.signatureId] = (out[i.signatureId] ?? 0) + 1;
  }
  return out;
}

function unifiedDiff(path: string, before: string, after: string): string {
  if (before === after) return "";
  const a = before.split("\n");
  const b = after.split("\n");
  const lines = [`--- a/${path}`, `+++ b/${path}`];
  const max = Math.max(a.length, b.length);
  let hunk: string[] = [];
  const flush = () => {
    if (hunk.length === 0) return;
    lines.push(...hunk.slice(0, 80));
    if (hunk.length > 80) lines.push(`@@ … ${hunk.length - 80} more lines omitted @@`);
    hunk = [];
  };
  for (let i = 0; i < max; i++) {
    const left = a[i];
    const right = b[i];
    if (left === right) continue;
    if (left !== undefined && right === undefined) hunk.push(`-${left}`);
    else if (left === undefined && right !== undefined) hunk.push(`+${right}`);
    else {
      hunk.push(`-${left}`);
      hunk.push(`+${right}`);
    }
  }
  flush();
  return lines.join("\n");
}

export function runCleansCodeSmoke() {
  const files = loadSmokeCustomerFiles();
  const before = analyzeHead({ files, context: CONTEXT });
  const ready = before.corrections.filter((c) => c.ready);
  const picked = pickReadyAtomicCorrection(before.corrections);
  const adviseOnly = before.instances.filter(
    (i) => i.act === "advise" || i.act === "refuse",
  );

  let work: FileMap = { ...files };
  const applied: Array<{
    signatureId: string;
    filePath: string;
    filesTouched: string[];
    trustTier: string;
    confidence: number;
  }> = [];

  if (picked) {
    const entries =
      picked.files && picked.files.length > 0
        ? picked.files
        : [
            {
              path: picked.filePath,
              newContent: picked.newFileContent,
              kind: "modify" as const,
            },
          ];
    for (const f of entries) {
      if (f.kind === "delete") delete work[f.path];
      else work[f.path] = f.newContent;
    }
    const sig =
      before.instances.find((i) => i.id === picked.instanceId)?.signatureId ??
      picked.audit?.signatureId ??
      "unknown";
    applied.push({
      signatureId: sig,
      filePath: picked.filePath,
      filesTouched: entries.map((f) => f.path),
      trustTier: picked.trustTier ?? "?",
      confidence: picked.confidence ?? 0,
    });
  }

  const after = analyzeHead({
    files: work,
    context: { ...CONTEXT, skipSandboxValidation: true },
  });

  const changedPaths = [
    ...new Set([
      ...Object.keys(work).filter((p) => work[p] !== files[p]),
      ...Object.keys(files).filter((p) => work[p] === undefined),
    ]),
  ].sort();

  mkdirSync(CLEANED_DIR, { recursive: true });
  for (const p of changedPaths) {
    const afterText = work[p];
    if (afterText === undefined) continue;
    const dest = join(CLEANED_DIR, p);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, afterText, "utf8");
  }

  const diffs = changedPaths.map((p) => ({
    path: p,
    diff: unifiedDiff(p, files[p] ?? "", work[p] ?? ""),
  }));

  const beforeCounts = countBySignature(before.instances);
  const afterCounts = countBySignature(after.instances);
  const signatures = [
    ...new Set([...Object.keys(beforeCounts), ...Object.keys(afterCounts)]),
  ].sort();

  const cleanedSignatures = signatures.filter(
    (s) => (afterCounts[s] ?? 0) < (beforeCounts[s] ?? 0),
  );
  const remainingReady = after.corrections.filter((c) => c.ready).length;

  const report = [
    "# Smoke — o DevRefract limpa o código?",
    "",
    `> **Data:** ${new Date().toISOString()}`,
    `> **Engine:** ${ENGINE_VERSION} · **Catálogo:** ${CATALOG_VERSION}`,
    `> **Repo:** \`fixtures/smoke-customer\` (Acme Checkout Portal, dívida plantada)`,
    `> **Ficheiros:** ${Object.keys(files).length}`,
    "",
    "## Resposta curta",
    "",
    before.instances.length === 0
      ? "Não encontrou findings — o fixture está vazio ou a engine falhou."
      : [
          `Encontrou **${before.instances.length} findings**.`,
          `Tinha **${ready.length} correções ready**; aplicou **${applied.length} ChangeSet atómico** (não 25 last-write-wins).`,
          `Depois: **${after.instances.length} findings** (Δ ${after.instances.length - before.instances.length}).`,
          remainingReady === 0
            ? "Não restam Corrects ready no código já limpo."
            : `Ainda restam **${remainingReady} Corrects ready** — um Accept aplica um movimento, não o lote.`,
          adviseOnly.length > 0
            ? `**${adviseOnly.length} findings** ficam em Advise/Refuse: a engine **explica**, não inventa um patch.`
            : "",
        ]
          .filter(Boolean)
          .join(" "),
    "",
    "## O que foi detectado (antes)",
    "",
    "| Signature | Count |",
    "|-----------|------:|",
    ...signatures.map(
      (s) => `| \`${s}\` | ${beforeCounts[s] ?? 0} |`,
    ),
    "",
    "## O que realmente mudou no código (depois de aplicar Corrects)",
    "",
    cleanedSignatures.length === 0
      ? "_Nenhuma signature baixou de contagem. A engine detecta mas nesta passagem não limpou._"
      : [
          "| Signature | Antes | Depois |",
          "|-----------|------:|-------:|",
          ...signatures.map(
            (s) =>
              `| \`${s}\` | ${beforeCounts[s] ?? 0} | ${afterCounts[s] ?? 0} |`,
          ),
        ].join("\n"),
    "",
    `Ficheiros reescritos: **${changedPaths.length}**`,
    "",
    changedPaths.length
      ? changedPaths.map((p) => `- \`${p}\``).join("\n")
      : "_Nenhum ficheiro alterado._",
    "",
    "## Correções aplicadas (um ChangeSet atómico)",
    "",
    applied.length === 0
      ? "_Zero Corrects ready atómicos — neste fixture a engine só aconselha._"
      : [
          "| Signature | Ficheiro | Tier | Confiança | Ficheiros tocados |",
          "|-----------|----------|------|----------:|-------------------|",
          ...applied.map(
            (a) =>
              `| \`${a.signatureId}\` | \`${a.filePath}\` | ${a.trustTier} | ${a.confidence} | ${a.filesTouched.map((f) => `\`${f}\``).join(", ")} |`,
          ),
        ].join("\n"),
    "",
    "## O que **não** limpa (honesto)",
    "",
    adviseOnly.length === 0
      ? "_Nenhum Advise/Refuse neste run._"
      : [
          "Estes findings existem e são reais, mas **não há patch determinístico** (ou o Act desceu). Um humano tem de decidir.",
          "",
          "| Act | Signature | Ficheiro | Título |",
          "|-----|-----------|----------|--------|",
          ...adviseOnly.slice(0, 40).map((i) => {
            const title = (i.title ?? "").replace(/\|/g, "\\|").slice(0, 80);
            return `| ${i.act} | \`${i.signatureId}\` | \`${i.filePath}\` | ${title} |`;
          }),
          adviseOnly.length > 40 ? `\n_… +${adviseOnly.length - 40} omitidos_` : "",
        ]
          .filter(Boolean)
          .join("\n"),
    "",
    "## Diffs (prova de limpeza)",
    "",
    diffs.length === 0
      ? "_Sem diffs — nada foi aplicado._"
      : diffs
          .map(
            (d) =>
              `### \`${d.path}\`\n\n\`\`\`diff\n${d.diff.slice(0, 3500)}\n\`\`\`\n`,
          )
          .join("\n"),
    "",
    "## Como ler isto",
    "",
    "- **Limpa** = Correct ready + apply + o mesmo finding some ou a signature desce de contagem, com diff visível.",
    "- **Não promete limpar tudo** = Security e muita dívida estrutural ficam Advise. Isso é a lei de confiança, não um bug.",
    "- Cópia aplicada em `fixtures/smoke-customer/.smoke-out/cleaned/`.",
    "",
  ].join("\n");

  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, report, "utf8");

  return {
    engineVersion: ENGINE_VERSION,
    catalogVersion: CATALOG_VERSION,
    fileCount: Object.keys(files).length,
    instancesBefore: before.instances.length,
    instancesAfter: after.instances.length,
    readyApplied: applied.length,
    remainingReady,
    filesChanged: changedPaths.length,
    beforeCounts,
    afterCounts,
    layerViolationBefore: beforeCounts.layer_violation ?? 0,
    layerViolationAfter: afterCounts.layer_violation ?? 0,
    reportPath: REPORT_PATH,
  };
}

const isDirect =
  process.argv[1] &&
  (process.argv[1].endsWith("runCleansCodeSmoke.ts") ||
    process.argv[1].endsWith("runCleansCodeSmoke.js"));

if (isDirect) {
  const result = runCleansCodeSmoke();
  console.log(JSON.stringify(result, null, 2));
}
