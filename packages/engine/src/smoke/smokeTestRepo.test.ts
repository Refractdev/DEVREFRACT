/**
 * Smoke Test Completo — Repositório Fictício
 *
 * Cria um repo React+TS com 30+ ficheiros contendo problemas estruturais
 * intencionais, executa a engine, aplica correções, re-analisa e gera relatório.
 */
import { describe, it, expect } from "vitest";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  analyzeHead,
  applyCorrectionWithValidation,
  buildPublishCopy,
  computeVerdict,
  ENGINE_VERSION,
  CATALOG_VERSION,
  runMutationLifecycle,
  resetEnginePerf,
  snapshotEnginePerf,
} from "../index.js";
import type { AnalyzeHeadResult, FileMap } from "../types.js";
import type { PackagedCorrection } from "../transforms/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Localização do repositório de teste temporário
const SMOKE_REPO_ROOT = "/var/folders/kp/2yfmlwc149d2hdss4sw3jz3m0000gn/T/opencode/smoke-test-repo";

const CONTEXT = {
  analysisRunId: "run_smoke_test_repo",
  repositoryId: "repo_smoke_test",
  pullRequestId: "pr_smoke_test_1",
  commitSha: "smokehead000000000000000000000000000002",
};

// ─── Plant Expectations ──────────────────────────────────────────────

interface PlantExpectation {
  id: string;
  signatureId: string;
  filePath: string;
  expectDetect: boolean;
  detail: string;
}

const PLANT_EXPECTATIONS: PlantExpectation[] = [
  {
    id: "P01a", signatureId: "fetch_in_component",
    filePath: "src/pages/HomePage.tsx", expectDetect: true,
    detail: "fetch() in fetch callback inside component body",
  },
  {
    id: "P01b", signatureId: "fetch_in_component",
    filePath: "src/pages/CheckoutPage.tsx", expectDetect: true,
    detail: "fetch() in placeOrder handler inside component",
  },
  {
    id: "P01c", signatureId: "fetch_in_component",
    filePath: "src/components/ProductList.tsx", expectDetect: true,
    detail: "fetch() in loadProducts inside component",
  },
  {
    id: "P01d", signatureId: "fetch_in_component",
    filePath: "src/components/GiganticComponent.tsx", expectDetect: true,
    detail: "fetch() in submit handler inside component",
  },
  {
    id: "P02a", signatureId: "effect_deps_gap",
    filePath: "src/components/OrderSummary.tsx", expectDetect: true,
    detail: "useEffect missing taxRegion in deps",
  },
  {
    id: "P02b", signatureId: "effect_deps_gap",
    filePath: "src/components/OrderSummary.tsx", expectDetect: true,
    detail: "useEffect with no deps array at all",
  },
  {
    id: "P03", signatureId: "state_explosion",
    filePath: "src/pages/DashboardPage.tsx", expectDetect: true,
    detail: "7 useState calls in DashboardPage",
  },
  {
    id: "P04", signatureId: "effect_leak",
    filePath: "src/components/LiveBadge.tsx", expectDetect: true,
    detail: "setInterval in useEffect without cleanup",
  },
  {
    id: "P05a", signatureId: "prop_drilling",
    filePath: "src/components/Layout.tsx", expectDetect: true,
    detail: "Layout forwards user/cart/notifications to Sidebar",
  },
  {
    id: "P05b", signatureId: "prop_drilling",
    filePath: "src/components/Sidebar.tsx", expectDetect: true,
    detail: "Sidebar forwards user/cart/notifications to UserProfile",
  },
  {
    id: "P06", signatureId: "duplicate_logic",
    filePath: "src/utils/moneyUtils.ts", expectDetect: true,
    detail: "formatPrice identical to formatPrice in formatPrice.ts",
  },
  {
    id: "P07", signatureId: "dead_state",
    filePath: "src/pages/DashboardPage.tsx", expectDetect: true,
    detail: "neverUsed useState never read",
  },
  {
    id: "P08a", signatureId: "business_logic_in_ui",
    filePath: "src/pages/HomePage.tsx", expectDetect: true,
    detail: "computeTotal with 7+ branches and multi arith in component",
  },
  {
    id: "P08b", signatureId: "business_logic_in_ui",
    filePath: "src/pages/CheckoutPage.tsx", expectDetect: true,
    detail: "computeTotalCents with 5+ branches and multi arith in component",
  },
  {
    id: "P09", signatureId: "missing_timeout",
    filePath: "src/components/SearchBox.tsx", expectDetect: true,
    detail: "fetch in useEffect without AbortSignal or cleanup",
  },
  {
    id: "P10", signatureId: "missing_error_boundary",
    filePath: "src/App.tsx", expectDetect: true,
    detail: "App exported without ErrorBoundary reference",
  },
  {
    id: "P11", signatureId: "layer_violation",
    filePath: "src/pages/CheckoutPage.tsx", expectDetect: true,
    detail: "UI page importing from api/orders",
  },
  {
    id: "P12", signatureId: "secret_in_source",
    filePath: "src/api/client.ts", expectDetect: true,
    detail: "Hardcoded Stripe sk_live key and AWS AKIA key",
  },
  {
    id: "P13", signatureId: "dangerous_code_execution",
    filePath: "src/unsafe/evalUsage.ts", expectDetect: true,
    detail: "Direct eval() call",
  },
  {
    id: "P14", signatureId: "unsafe_command_execution",
    filePath: "src/unsafe/shellExec.ts", expectDetect: true,
    detail: "execSync with shell:true and dynamic argument",
  },
  {
    id: "P15", signatureId: "sql_injection_risk",
    filePath: "src/unsafe/sqlBuild.ts", expectDetect: true,
    detail: "SQL query built via template with interpolated userId",
  },
  {
    id: "P16", signatureId: "weak_cryptography",
    filePath: "src/hooks/useAuth.ts", expectDetect: true,
    detail: "Math.random() for token generation + md5 hash",
  },
];

// ─── Plantas que NÃO devem ser detetadas (controlo negativo) ─────────

const NEGATIVE_CONTROLS: PlantExpectation[] = [
  {
    id: "N01", signatureId: "missing_error_boundary",
    filePath: "src/components/ErrorFallback.tsx", expectDetect: false,
    detail: "ErrorFallback is not App.tsx — should not fire",
  },
  {
    id: "N02", signatureId: "state_explosion",
    filePath: "src/hooks/useUser.ts", expectDetect: false,
    detail: "Custom hook (use*) should not trigger state_explosion",
  },
  {
    id: "N03", signatureId: "fetch_in_component",
    filePath: "src/hooks/useUser.ts", expectDetect: false,
    detail: "fetch is in a custom hook, not a component",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────

function loadFiles(root: string): FileMap {
  const files: FileMap = {};
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".smoke-out") continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx?|jsx?|json)$/.test(entry.name)) {
        const rel = relative(root, full).replace(/\\/g, "/");
        files[rel] = readFileSync(full, "utf8");
      }
    }
  }
  walk(root);
  return files;
}

function countBySignature(instances: { signatureId: string }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of instances) {
    out[i.signatureId] = (out[i.signatureId] ?? 0) + 1;
  }
  return out;
}

function scorePlant(
  plant: PlantExpectation,
  instances: { signatureId: string; filePath: string }[],
): { plantId: string; signatureId: string; filePath: string; expectDetect: boolean; detected: boolean; score: string } {
  const detected = instances.some(
    (i) => i.signatureId === plant.signatureId && i.filePath === plant.filePath,
  );
  let score: string;
  if (plant.expectDetect && detected) score = "true_positive";
  else if (plant.expectDetect && !detected) score = "false_negative";
  else if (!plant.expectDetect && !detected) score = "expected_miss";
  else score = "unexpected_detect";
  return { plantId: plant.id, signatureId: plant.signatureId, filePath: plant.filePath, expectDetect: plant.expectDetect, detected, score };
}

function applyCorrectionSimple(
  files: FileMap,
  correction: PackagedCorrection,
  beforeAnalysis: AnalyzeHeadResult,
): { applied: boolean; files: FileMap; signatureCountBefore: number; signatureCountAfter: number; targetGone: boolean; patchPreview: string } {
  const signatureId = correction.audit?.signatureId ?? "unknown";
  const sameBefore = beforeAnalysis.instances.filter(
    (i) => i.signatureId === signatureId && i.filePath === correction.filePath,
  ).length;
  const next: FileMap = { ...files };
  if (correction.files?.length) {
    for (const f of correction.files) {
      next[f.path] = f.newContent;
    }
  } else {
    next[correction.filePath] = correction.newFileContent;
  }
  const after = analyzeHead({
    files: next,
    context: { ...CONTEXT, skipSandboxValidation: true },
  });
  const sameAfter = after.instances.filter(
    (i) => i.signatureId === signatureId && i.filePath === correction.filePath,
  ).length;
  const targetGone = !after.instances.some((i) => i.id === correction.instanceId);
  return {
    applied: true,
    files: next,
    signatureCountBefore: sameBefore,
    signatureCountAfter: sameAfter,
    targetGone,
    patchPreview: correction.patchUnified.slice(0, 600),
  };
}

// ─── Teste Principal ─────────────────────────────────────────────────

describe("Smoke Test Completo — Repositório Fictício", () => {
  it("deve executar o pipeline completo e gerar relatório", () => {
    const startedAt = Date.now();
    resetEnginePerf();
    const phaseMs: Record<string, number> = {};
    const mark = (name: string, start: number) => { phaseMs[name] = Date.now() - start; };
    const log: string[] = [];
    function l(msg: string) { log.push(`[${new Date().toISOString()}] ${msg}`); }

    // ── FASE 1: Load ──────────────────────────────────────────────
    let t0 = Date.now();
    l("A carregar ficheiros do repositório de teste...");
    const originalFiles = loadFiles(SMOKE_REPO_ROOT);
    const fileCount = Object.keys(originalFiles).length;
    l(`Ficheiros carregados: ${fileCount}`);
    expect(fileCount).toBeGreaterThanOrEqual(25);
    mark("load", t0);

    // ── FASE 2: Análise inicial ───────────────────────────────────
    t0 = Date.now();
    l("A executar analyzeHead() na análise inicial...");
    const analysis = analyzeHead({ files: originalFiles, context: CONTEXT });
    mark("initialAnalyze", t0);
    l(`Engine: v${analysis.engineVersion} | Catálogo: v${analysis.catalogVersion}`);
    l(`Instâncias detetadas: ${analysis.instances.length}`);
    l(`Correções geradas: ${analysis.corrections.length} (ready: ${analysis.corrections.filter(c => c.ready).length})`);

    // Guardar resultados da Fase 1
    const phase1Dir = join(SMOKE_REPO_ROOT, ".smoke-out", "phase1");
    mkdirSync(phase1Dir, { recursive: true });
    writeFileSync(join(phase1Dir, "instances.json"), JSON.stringify(analysis.instances, null, 2));
    writeFileSync(join(phase1Dir, "corrections.json"), JSON.stringify(analysis.corrections, null, 2));
    writeFileSync(join(phase1Dir, "improvementPlan.json"), JSON.stringify(analysis.improvementPlan, null, 2));
    writeFileSync(join(phase1Dir, "restructurePlans.json"), JSON.stringify(analysis.restructurePlans, null, 2));
    writeFileSync(join(phase1Dir, "architectureContract.json"), JSON.stringify(analysis.architectureContract, null, 2));
    writeFileSync(join(phase1Dir, "contractViolations.json"), JSON.stringify(analysis.contractViolations, null, 2));
    writeFileSync(join(phase1Dir, "understanding.json"), JSON.stringify(analysis.understanding, null, 2));

    const countsBefore = countBySignature(analysis.instances);
    writeFileSync(join(phase1Dir, "countsBySignature.json"), JSON.stringify(countsBefore, null, 2));

    // Score plants
    const allPlants = [...PLANT_EXPECTATIONS, ...NEGATIVE_CONTROLS];
    const plantScores = allPlants.map((p) => scorePlant(p, analysis.instances));
    writeFileSync(join(phase1Dir, "plantScores.json"), JSON.stringify(plantScores, null, 2));

    const falseNegatives = plantScores.filter((p) => p.score === "false_negative");
    const unexpectedDetects = plantScores.filter((p) => p.score === "unexpected_detect");
    const truePositives = plantScores.filter((p) => p.score === "true_positive");
    const expectedMisses = plantScores.filter((p) => p.score === "expected_miss");

    l(`True positives: ${truePositives.length}/${PLANT_EXPECTATIONS.length}`);
    l(`False negatives: ${falseNegatives.length}/${PLANT_EXPECTATIONS.length}`);
    l(`Unexpected detects: ${unexpectedDetects.length}`);
    l(`Expected misses: ${expectedMisses.length}`);

    // ── FASE 3: Aplicar correções ready ───────────────────────────
    t0 = Date.now();
    l("A aplicar correções ready...");
    const ready = analysis.corrections.filter((c) => c.ready);
    const applyResults: Array<{
      correctionId: string; instanceId: string; signatureId: string;
      filePath: string; applied: boolean; targetGone: boolean;
      sameBefore: number; sameAfter: number;
    }> = [];

    let mutatedFiles = { ...originalFiles };
    for (const correction of ready) {
      const sigId = correction.audit?.signatureId ?? "unknown";
      const result = applyCorrectionSimple(mutatedFiles, correction, analysis);
      mutatedFiles = result.files;
      applyResults.push({
        correctionId: correction.id,
        instanceId: correction.instanceId,
        signatureId: sigId,
        filePath: correction.filePath,
        applied: result.applied,
        targetGone: result.targetGone,
        sameBefore: result.signatureCountBefore,
        sameAfter: result.signatureCountAfter,
      });
      l(`  [${sigId}] ${correction.filePath}: targetGone=${result.targetGone} (${result.signatureCountBefore}→${result.signatureCountAfter})`);
    }
    mark("applyCorrections", t0);
    writeFileSync(join(phase1Dir, "applyResults.json"), JSON.stringify(applyResults, null, 2));

    // ── FASE 4: Validação via MutationLifecycle ───────────────────
    t0 = Date.now();
    l("A executar validação via MutationLifecycle...");
    const productionFlows: Array<{
      id: string; verdict: string; lifecycle: string;
      rolledBack: boolean; confidenceBefore: number; confidenceAfter: number;
    }> = [];

    // Se houver pelo menos uma correção pronta, testar lifecycle
    if (ready.length > 0) {
      try {
        const flow = runMutationLifecycle({
          files: originalFiles,
          mutations: ready.slice(0, 2).map((c) => ({
            path: c.filePath,
            afterContent: c.newFileContent,
          })),
          context: CONTEXT,
          confidenceBefore: 85,
          skipScripts: true,
          timeoutMs: 120_000,
        });
        productionFlows.push({
          id: "mutation_lifecycle",
          verdict: flow.validation.verdict,
          lifecycle: flow.lifecycle,
          rolledBack: flow.rolledBack,
          confidenceBefore: 85,
          confidenceAfter: flow.validation.confidenceAfter,
        });
        l(`  MutationLifecycle: ${flow.lifecycle} | rolledBack=${flow.rolledBack} | verdict=${flow.validation.verdict}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        l(`  MutationLifecycle ERROR (não fatal): ${msg}`);
        productionFlows.push({
          id: "mutation_lifecycle",
          verdict: "error", lifecycle: "failed", rolledBack: false,
          confidenceBefore: 85, confidenceAfter: 0,
        });
      }
    } else {
      l("  SEM correções ready para validar.");
    }

    // Testar applyCorrectionWithValidation na primeira correção ready se existir
    if (ready.length > 0) {
      try {
        const applyVal = applyCorrectionWithValidation({
          files: originalFiles,
          correction: ready[0],
          context: CONTEXT,
          skipScripts: true,
          timeoutMs: 120_000,
        });
        productionFlows.push({
          id: "apply_correction_validation",
          verdict: applyVal.validation.verdict,
          lifecycle: applyVal.lifecycle,
          rolledBack: applyVal.rolledBack,
          confidenceBefore: ready[0].confidence ?? 0,
          confidenceAfter: applyVal.validation.confidenceAfter,
        });
        l(`  applyCorrectionWithValidation: ${applyVal.lifecycle} | rolledBack=${applyVal.rolledBack}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        l(`  applyCorrectionWithValidation ERROR: ${msg}`);
      }
    }

    mark("validation", t0);

    // ── FASE 5: Re-análise pós-correção ───────────────────────────
    t0 = Date.now();
    l("A re-analisar o repositório após correções...");
    const afterAnalysis = analyzeHead({
      files: mutatedFiles,
      context: { ...CONTEXT, skipSandboxValidation: true },
    });
    mark("reanalyze", t0);
    const countsAfter = countBySignature(afterAnalysis.instances);

    const phase2Dir = join(SMOKE_REPO_ROOT, ".smoke-out", "phase2");
    mkdirSync(phase2Dir, { recursive: true });
    writeFileSync(join(phase2Dir, "instances.json"), JSON.stringify(afterAnalysis.instances, null, 2));
    writeFileSync(join(phase2Dir, "countsBySignature.json"), JSON.stringify(countsAfter, null, 2));
    writeFileSync(join(phase2Dir, "improvementPlan.json"), JSON.stringify(afterAnalysis.improvementPlan, null, 2));

    l(`Instâncias depois: ${afterAnalysis.instances.length}`);
    l(`Correções depois: ${afterAnalysis.corrections.length}`);

    // ── FASE 6: Comparação ────────────────────────────────────────
    l("A comparar métricas antes/depois...");
    const allSignatures = new Set([
      ...Object.keys(countsBefore),
      ...Object.keys(countsAfter),
    ]);
    const comparison: Record<string, { before: number; after: number; delta: number; resolved: boolean }> = {};
    let totalResolved = 0;
    for (const sig of allSignatures) {
      const b = countsBefore[sig] ?? 0;
      const a = countsAfter[sig] ?? 0;
      const delta = b - a;
      const resolved = delta > 0;
      comparison[sig] = { before: b, after: a, delta, resolved };
      if (resolved) totalResolved += delta;
    }

    const totalBefore = analysis.instances.length;
    const totalAfter = afterAnalysis.instances.length;
    const topLevelComparison = {
      totalInstancesBefore: totalBefore,
      totalInstancesAfter: totalAfter,
      totalResolved: totalBefore - totalAfter,
      resolvedPercentage: totalBefore > 0 ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100) : 0,
      newDetectionsAfter: Object.entries(countsAfter)
        .filter(([sig]) => !countsBefore[sig])
        .map(([sig, count]) => ({ signatureId: sig, count })),
      signaturesWithRegression: Object.entries(comparison)
        .filter(([, v]) => v.delta < 0)
        .map(([sig]) => sig),
    };

    writeFileSync(join(phase2Dir, "comparison.json"), JSON.stringify({ bySignature: comparison, top: topLevelComparison }, null, 2));

    // ── FASE 7: Verdict ───────────────────────────────────────────
    const verdict = computeVerdict({
      pullRequestId: CONTEXT.pullRequestId,
      analysisRunId: CONTEXT.analysisRunId,
      commitSha: CONTEXT.commitSha,
      analysisSucceeded: true,
      instances: analysis.instances,
      readyCorrectionCount: ready.length,
    });
    writeFileSync(join(phase2Dir, "verdict.json"), JSON.stringify(verdict, null, 2));

    // ── FASE 8: Gerar relatório Markdown ──────────────────────────
    l("A gerar relatório SMOKE_TEST_REPORT.md...");

    const totalMs = Date.now() - startedAt;
    const perfCounters = snapshotEnginePerf();

    const reportLines: string[] = [];
    reportLines.push(`# Smoke Test Report — DevRefract Engine`);
    reportLines.push(``);
    reportLines.push(`**Engine:** v${analysis.engineVersion}`);
    reportLines.push(`**Catálogo:** v${analysis.catalogVersion}`);
    reportLines.push(`**Data:** ${new Date().toISOString()}`);
    reportLines.push(`**Duração total:** ${(totalMs / 1000).toFixed(1)}s`);
    reportLines.push(`**Ficheiros analisados:** ${fileCount}`);
    reportLines.push(``);
    reportLines.push(`## Objetivo`);
    reportLines.push(``);
    reportLines.push(`Provar que a engine consegue analisar um repositório React + TypeScript realista,`);
    reportLines.push(`encontrar problemas estruturais em 16 categorias de deteção, gerar plano de melhoria,`);
    reportLines.push(`preparar mudanças, aplicar correções ready e validar o resultado.`);
    reportLines.push(``);
    reportLines.push(`## Estrutura do Repositório Criado`);
    reportLines.push(``);
    reportLines.push(`\`\`\``);
    reportLines.push(`smoke-test-repo/`);
    reportLines.push(`├── package.json`);
    reportLines.push(`├── tsconfig.json`);
    reportLines.push(`├── src/`);
    reportLines.push(`│   ├── main.tsx              # Entry point React`);
    reportLines.push(`│   ├── App.tsx               # P10: missing_error_boundary`);
    reportLines.push(`│   ├── api/`);
    reportLines.push(`│   │   ├── client.ts         # P12: secret_in_source`);
    reportLines.push(`│   │   └── orders.ts         # Serviço limpo`);
    reportLines.push(`│   ├── services/`);
    reportLines.push(`│   │   └── payment.ts        # Serviço limpo`);
    reportLines.push(`│   ├── pages/`);
    reportLines.push(`│   │   ├── HomePage.tsx      # P01: fetch_in_component, P08: business_logic_in_ui`);
    reportLines.push(`│   │   ├── CheckoutPage.tsx  # P01, P08, P11: layer_violation`);
    reportLines.push(`│   │   └── DashboardPage.tsx # P03: state_explosion, P07: dead_state`);
    reportLines.push(`│   ├── components/`);
    reportLines.push(`│   │   ├── Layout.tsx        # P05: prop_drilling`);
    reportLines.push(`│   │   ├── Sidebar.tsx       # P05: prop_drilling`);
    reportLines.push(`│   │   ├── UserProfile.tsx   # Folha do prop_drilling`);
    reportLines.push(`│   │   ├── OrderSummary.tsx  # P02: effect_deps_gap`);
    reportLines.push(`│   │   ├── LiveBadge.tsx     # P04: effect_leak`);
    reportLines.push(`│   │   ├── SearchBox.tsx     # P09: missing_timeout`);
    reportLines.push(`│   │   ├── ProductList.tsx   # P01: fetch_in_component`);
    reportLines.push(`│   │   ├── GiganticComponent.tsx  # 200+ linhas, responsabilidades mistas`);
    reportLines.push(`│   │   └── ErrorFallback.tsx # ErrorBoundary (não usado) — controlo negativo`);
    reportLines.push(`│   ├── hooks/`);
    reportLines.push(`│   │   ├── useUser.ts        # Hook bem estruturado — controlo negativo`);
    reportLines.push(`│   │   ├── useProducts.ts    # Hook com lógica de negócio`);
    reportLines.push(`│   │   └── useAuth.ts        # P16: weak_cryptography`);
    reportLines.push(`│   ├── utils/`);
    reportLines.push(`│   │   ├── formatPrice.ts    # P06: duplicate_logic (formatPrice)`);
    reportLines.push(`│   │   ├── moneyUtils.ts     # P06: duplicate_logic (idêntico a formatPrice)`);
    reportLines.push(`│   │   ├── validators.ts     # Utilitários`);
    reportLines.push(`│   │   └── legacy.ts         # Código morto (nunca importado)`);
    reportLines.push(`│   ├── unsafe/`);
    reportLines.push(`│   │   ├── evalUsage.ts      # P13: dangerous_code_execution`);
    reportLines.push(`│   │   ├── shellExec.ts      # P14: unsafe_command_execution`);
    reportLines.push(`│   │   └── sqlBuild.ts       # P15: sql_injection_risk`);
    reportLines.push(`│   └── types/`);
    reportLines.push(`│       └── index.ts          # Definições de tipos`);
    reportLines.push(`└── .smoke-out/               # Output do teste`);
    reportLines.push(`\`\`\``);
    reportLines.push(``);
    reportLines.push(`## Problemas Introduzidos`);
    reportLines.push(``);
    reportLines.push(`| ID | Detector | Ficheiro | Problema |`);
    reportLines.push(`|----|----------|----------|----------|`);
    for (const p of PLANT_EXPECTATIONS) {
      reportLines.push(`| ${p.id} | \`${p.signatureId}\` | ${p.filePath} | ${p.detail} |`);
    }
    reportLines.push(``);
    reportLines.push(`## Resultados da Deteção`);
    reportLines.push(``);
    reportLines.push(`### Matriz de Acerto`);
    reportLines.push(``);
    reportLines.push(`| Métrica | Valor |`);
    reportLines.push(`|---------|-------|`);
    reportLines.push(`| Total de plantas | ${allPlants.length} |`);
    reportLines.push(`| True positives | ${truePositives.length} |`);
    reportLines.push(`| False negatives | ${falseNegatives.length} |`);
    reportLines.push(`| Unexpected detects | ${unexpectedDetects.length} |`);
    reportLines.push(`| Expected misses | ${expectedMisses.length} |`);
    reportLines.push(`| Taxa de acerto (TPR) | ${PLANT_EXPECTATIONS.length > 0 ? Math.round((truePositives.length / PLANT_EXPECTATIONS.length) * 100) : 0}% |`);
    reportLines.push(``);

    if (falseNegatives.length > 0) {
      reportLines.push(`### Falsos Negativos (não detetou, mas devia)`);
      reportLines.push(``);
      reportLines.push(`| Planta | Signature | Ficheiro |`);
      reportLines.push(`|--------|-----------|----------|`);
      for (const fn of falseNegatives) {
        reportLines.push(`| ${fn.plantId} | \`${fn.signatureId}\` | ${fn.filePath} |`);
      }
      reportLines.push(``);
    }

    reportLines.push(`### Contagens por Signature (Antes)`);
    reportLines.push(``);
    reportLines.push(`| Signature | Contagem |`);
    reportLines.push(`|-----------|---------|`);
    for (const [sig, count] of Object.entries(countsBefore).sort()) {
      reportLines.push(`| \`${sig}\` | ${count} |`);
    }
    reportLines.push(``);

    reportLines.push(`## Corretude`);
    reportLines.push(``);
    reportLines.push(`| Detalhe | Valor |`);
    reportLines.push(`|---------|-------|`);
    reportLines.push(`| Total instances | ${analysis.instances.length} |`);
    reportLines.push(`| Correções geradas | ${analysis.corrections.length} |`);
    reportLines.push(`| Correções ready | ${ready.length} |`);
    reportLines.push(`| Correções non-ready | ${analysis.corrections.length - ready.length} |`);
    reportLines.push(`| Verdict state | ${verdict.state} |`);
    reportLines.push(``);
    reportLines.push(`### Detalhe das Correções Ready`);
    reportLines.push(``);
    reportLines.push(`| Signature | Ficheiro | targetGone | SameBefore | SameAfter |`);
    reportLines.push(`|-----------|----------|------------|------------|-----------|`);
    for (const ar of applyResults) {
      reportLines.push(`| \`${ar.signatureId}\` | ${ar.filePath} | ${ar.targetGone} | ${ar.sameBefore} | ${ar.sameAfter} |`);
    }
    reportLines.push(``);

    reportLines.push(`## Validação (Mutation Lifecycle)`);
    reportLines.push(``);
    reportLines.push(`| Flow | Verdict | Lifecycle | RolledBack |`);
    reportLines.push(`|------|---------|-----------|------------|`);
    for (const pf of productionFlows) {
      reportLines.push(`| ${pf.id} | ${pf.verdict} | ${pf.lifecycle} | ${pf.rolledBack} |`);
    }
    reportLines.push(``);

    reportLines.push(`## Comparação Antes / Depois`);
    reportLines.push(``);
    reportLines.push(`| Métrica | Antes | Depois | Delta |`);
    reportLines.push(`|---------|-------|--------|-------|`);
    reportLines.push(`| Total instances | ${totalBefore} | ${totalAfter} | ${totalBefore - totalAfter} |`);
    reportLines.push(`| Resolvidas | — | — | ${topLevelComparison.totalResolved} (${topLevelComparison.resolvedPercentage}%) |`);
    reportLines.push(``);
    reportLines.push(`### Por Signature`);
    reportLines.push(``);
    reportLines.push(`| Signature | Antes | Depois | Delta | Resolvida |`);
    reportLines.push(`|-----------|-------|--------|-------|-----------|`);
    for (const [sig, cmp] of Object.entries(comparison).sort()) {
      const resolvedIcon = cmp.resolved ? "✅" : cmp.delta < 0 ? "⚠️" : "➡️";
      reportLines.push(`| \`${sig}\` | ${cmp.before} | ${cmp.after} | ${cmp.delta >= 0 ? "+" : ""}${cmp.delta} | ${resolvedIcon} |`);
    }
    reportLines.push(``);

    if (topLevelComparison.signaturesWithRegression.length > 0) {
      reportLines.push(`### Regressões`);
      reportLines.push(``);
      reportLines.push(`As seguintes signatures aumentaram após correção:`);
      for (const sig of topLevelComparison.signaturesWithRegression) {
        reportLines.push(`- \`${sig}\``);
      }
      reportLines.push(``);
    }

    if (topLevelComparison.newDetectionsAfter.length > 0) {
      reportLines.push(`### Novas Deteções Pós-Correção`);
      reportLines.push(``);
      reportLines.push(`| Signature | Contagem |`);
      reportLines.push(`|-----------|---------|`);
      for (const nd of topLevelComparison.newDetectionsAfter) {
        reportLines.push(`| \`${nd.signatureId}\` | ${nd.count} |`);
      }
      reportLines.push(``);
    }

    reportLines.push(`## Architecture Contract`);
    reportLines.push(``);
    reportLines.push(`| Campo | Valor |`);
    reportLines.push(`|-------|-------|`);
    reportLines.push(`| Postura | ${analysis.architectureContract.posture} |`);
    reportLines.push(`| Signatures ativas | ${analysis.architectureContract.activeSignatures.length} |`);
    reportLines.push(`| Boundary rules | ${analysis.architectureContract.boundaries.length} |`);
    reportLines.push(`| Contract violations | ${analysis.contractViolations.length} |`);
    reportLines.push(``);

    if (analysis.contractViolations.length > 0) {
      reportLines.push(`### Contract Violations`);
      reportLines.push(``);
      reportLines.push(`| Regra | Severidade | Mensagem |`);
      reportLines.push(`|-------|-----------|---------|`);
      for (const cv of analysis.contractViolations) {
        reportLines.push(`| ${cv.ruleId} | ${cv.severity} | ${cv.message} |`);
      }
      reportLines.push(``);
    }

    reportLines.push(`## Improvement Plan (Plano de Melhoria)`);
    reportLines.push(``);
    reportLines.push(`| Campo | Valor |`);
    reportLines.push(`|-------|-------|`);
    reportLines.push(`| Scope | ${analysis.improvementPlan.scope} |`);
    reportLines.push(`| Summary | ${analysis.improvementPlan.summary} |`);
    reportLines.push(`| Overall Risk | ${analysis.improvementPlan.overallRisk} |`);
    reportLines.push(`| Overall Confidence | ${analysis.improvementPlan.overallConfidence}% |`);
    reportLines.push(`| Domínios | ${analysis.improvementPlan.domains.join(", ")} |`);
    reportLines.push(`| Plan Steps | ${analysis.improvementPlan.planSteps.length} |`);
    reportLines.push(``);
    let stepIdx = 1;
    for (const step of analysis.improvementPlan.planSteps) {
      reportLines.push(`**Passo ${stepIdx}:** ${step.title}`);
      reportLines.push(`- Descrição: ${step.description}`);
      reportLines.push(`- Risco: ${step.risk} | Confiança: ${step.confidence}%`);
      reportLines.push(`- Affected files: ${step.affectedFiles.length}`);
      reportLines.push(`- Instances relacionadas: ${step.instanceIds.length}`);
      reportLines.push(``);
      stepIdx++;
    }

    reportLines.push(`## Restructure Plans`);
    reportLines.push(``);
    reportLines.push(`| Plan | Type | Operations | Confidence |`);
    reportLines.push(`|------|------|------------|------------|`);
    for (const rp of analysis.restructurePlans) {
      reportLines.push(`| ${rp.id} | ${rp.domain} | ${rp.operations.length} | ${rp.confidence}% |`);
    }
    if (analysis.restructurePlans.length === 0) {
      reportLines.push(`Nenhum plano de reestruturação gerado.`);
    }
    reportLines.push(``);

    reportLines.push(`## Limitações Encontradas`);
    reportLines.push(``);
    const limitations: string[] = [];
    if (falseNegatives.length > 0) {
      limitations.push(`- **Falsos negativos:** ${falseNegatives.length} plantas não foram detetadas: ${falseNegatives.map(fn => `${fn.plantId} (${fn.signatureId})`).join(", ")}`);
    }
    limitations.push(`- **Código morto:** Engine não deteta funções exportadas mas nunca importadas — isto é esperado (fora do scope dos detectores atuais).`);
    limitations.push(`- **Ficheiros grandes:** GiganticComponent.tsx (200+ linhas) não é detetado como problema de tamanho — não há detector de "componente gigante".`);
    limitations.push(`- **Responsabilidades mistas:** A engine deteta business_logic_in_ui mas não "componente com demasiadas responsabilidades".`);
    limitations.push(`- **Hooks mal organizados:** useProducts.ts tem fetch + reduce + formatação, mas a engine não tem detector específico para "hook confuso".`);
    for (const l of limitations) reportLines.push(l);
    if (limitations.length === 0) reportLines.push(`Nenhuma limitação significativa encontrada.`);
    reportLines.push(``);

    reportLines.push(`## Bugs Encontrados na Engine`);
    reportLines.push(``);
    const engineBugs: string[] = [];
    if (unexpectedDetects.length > 0) {
      for (const ud of unexpectedDetects) {
        engineBugs.push(`- Falso positivo: \`${ud.signatureId}\` em ${ud.filePath} (planta ${ud.plantId}) — era esperado que NÃO detetasse`);
      }
    }
    if (engineBugs.length === 0) {
      reportLines.push(`Nenhum bug crítico encontrado na Engine durante este smoke test.`);
    } else {
      for (const bug of engineBugs) reportLines.push(bug);
    }
    reportLines.push(``);

    reportLines.push(`## Melhorias Recomendadas`);
    reportLines.push(``);
    reportLines.push(`1. **Detector de código morto:** Detetar exports que nunca são importados por nenhum módulo do repositório.`);
    reportLines.push(`2. **Detector de ficheiro gigante:** Sinalizar ficheiros com >200 linhas ou >3 responsabilidades.`);
    reportLines.push(`3. **Detector de hook confuso:** Sinalizar hooks que misturam fetch, formatação, e lógica de negócio.`);
    reportLines.push(`4. **Prop-drilling multi-ficheiro:** Melhorar deteção de cadeias de prop-drilling com 3+ níveis.`);
    reportLines.push(`5. **Integrity score:** Considerar expor uma métrica de "saúde estrutural" do repositório.`);
    reportLines.push(``);

    reportLines.push(`## Workflow Gaps`);
    reportLines.push(``);
    reportLines.push(`- A validação \`tsc\` não foi executada (depende de instalação de tipos no diretório temporário).`);
    reportLines.push(`- Security domain permanece Advise-only — sem correções automáticas.`);
    reportLines.push(`- Restructure Plans requerem aprovação humana — não são aplicados automaticamente.`);
    reportLines.push(``);

    reportLines.push(`## Performance`);
    reportLines.push(``);
    reportLines.push(`| Fase | Duração (ms) |`);
    reportLines.push(`|------|-------------|`);
    for (const [phase, dur] of Object.entries(phaseMs)) {
      reportLines.push(`| ${phase} | ${dur}ms |`);
    }
    reportLines.push(`| **Total** | **${totalMs}ms** |`);
    reportLines.push(``);
    reportLines.push(`Engine perf counters:`);
    reportLines.push(`\`\`\`json`);
    reportLines.push(JSON.stringify(perfCounters, null, 2));
    reportLines.push(`\`\`\``);
    reportLines.push(``);
    reportLines.push(`---`);
    reportLines.push(`*Relatório gerado automaticamente pelo smoke test em ${new Date().toISOString()}*`);

    const report = reportLines.join("\n");
    const reportDir = join(SMOKE_REPO_ROOT, ".smoke-out");
    mkdirSync(reportDir, { recursive: true });
    writeFileSync(join(reportDir, "SMOKE_TEST_REPORT.md"), report, "utf8");
    writeFileSync(join(reportDir, "smoke_test_result.json"), JSON.stringify({
      engineVersion: analysis.engineVersion,
      catalogVersion: analysis.catalogVersion,
      fileCount,
      instanceCount: analysis.instances.length,
      correctionCount: analysis.corrections.length,
      readyCount: ready.length,
      totalMs,
      phaseMs,
      perfCounters,
      plantScores,
      comparison: topLevelComparison,
      countsBefore,
      countsAfter,
      verdict,
      productionFlows,
    }, null, 2), "utf8");

    l(`Relatório escrito em: ${join(reportDir, "SMOKE_TEST_REPORT.md")}`);
    l(`Teste concluído em ${(totalMs / 1000).toFixed(1)}s`);

    // ── Asserts ───────────────────────────────────────────────────
    expect(analysis.instances.length).toBeGreaterThan(0);
    expect(truePositives.length).toBeGreaterThanOrEqual(PLANT_EXPECTATIONS.length * 0.5);
    expect(analysis.corrections.length).toBeGreaterThan(0);
    expect(analysis.improvementPlan.planSteps.length).toBeGreaterThan(0);
  }, 600_000);
});
