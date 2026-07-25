import {
  ARCHITECTURE_SIGNATURE_IDS,
  SECURITY_SIGNATURE_IDS,
  type MemoryAttentionArea,
  type MemoryAttentionKind,
  type MemoryOverview,
  type MemoryRepository,
  type MemoryRepositoryIntegrity,
} from "@devrefract/shared";
import { memoryApi } from "./memoryApi";
import {
  composeOverviewStream,
  type ActivityItem,
} from "./composeOverview";

const SECURITY = new Set(SECURITY_SIGNATURE_IDS);
const ARCHITECTURE = new Set(ARCHITECTURE_SIGNATURE_IDS);

export type PatternDomain = "security" | "architecture" | "other";

export type InsightsPattern = {
  signatureId: string;
  count: number;
  domain: PatternDomain;
};

export type InsightsAttentionItem = {
  repositoryId: string;
  repoLabel: string;
  kind: MemoryAttentionKind;
  title: string;
  detail: string;
  requiresManualAction: boolean;
};

export type InsightsCompose = {
  stream: ActivityItem[];
  patterns: InsightsPattern[];
  domains: {
    security: number;
    architecture: number;
    maintenance: number;
    other: number;
  };
  attention: InsightsAttentionItem[];
  coverage: {
    repos: number;
    protected: number;
    needsAttention: number;
    openFindings: number;
    securityFindings: number;
    correctReady: number;
  };
};

export function patternDomain(signatureId: string): PatternDomain {
  if (SECURITY.has(signatureId)) return "security";
  if (ARCHITECTURE.has(signatureId)) return "architecture";
  return "other";
}

export function domainLabel(domain: PatternDomain | MemoryAttentionKind): string {
  if (domain === "security") return "Security";
  if (domain === "architecture") return "Architecture";
  if (domain === "maintenance") return "Maintenance";
  return "Other";
}

function emptyDomains() {
  return { security: 0, architecture: 0, maintenance: 0, other: 0 };
}

function countAreasByKind(areas: MemoryAttentionArea[]) {
  const counts = emptyDomains();
  for (const area of areas) {
    counts[area.kind] += 1;
  }
  return counts;
}

/** Client-side Insights: stream + integrity rollup. No new API. */
export async function composeInsights(
  repositories: MemoryRepository[],
  overview: MemoryOverview,
): Promise<InsightsCompose> {
  const [overviewCompose, integrityRows] = await Promise.all([
    composeOverviewStream(repositories),
    Promise.all(
      repositories.map(async (repo) => {
        try {
          const integrity = await memoryApi.integrity(repo.id);
          return { repo, integrity };
        } catch {
          return { repo, integrity: null as MemoryRepositoryIntegrity | null };
        }
      }),
    ),
  ]);

  const patterns: InsightsPattern[] = overview.topSignatures.map((s) => ({
    signatureId: s.signatureId,
    count: s.count,
    domain: patternDomain(s.signatureId),
  }));

  const domains = emptyDomains();
  const attention: InsightsAttentionItem[] = [];
  let openFindings = 0;
  let securityFindings = 0;
  let correctReady = 0;

  for (const { repo, integrity } of integrityRows) {
    if (!integrity) continue;
    openFindings += integrity.openFindingCount;
    securityFindings += integrity.securityFindingCount;
    correctReady += integrity.correctReadyCount;

    const byKind = countAreasByKind(integrity.attentionAreas);
    domains.security += byKind.security;
    domains.architecture += byKind.architecture;
    domains.maintenance += byKind.maintenance;
    domains.other += byKind.other;

    const label = `${repo.ownerLogin}/${repo.name}`;
    for (const area of integrity.attentionAreas) {
      attention.push({
        repositoryId: repo.id,
        repoLabel: label,
        kind: area.kind,
        title: area.title,
        detail: area.detail,
        requiresManualAction: area.requiresManualAction,
      });
    }
  }

  // Prefer integrity area counts; if none yet, fall back to signature domains
  // so Security / Architecture still surface from recurring patterns.
  const domainTotal =
    domains.security +
    domains.architecture +
    domains.maintenance +
    domains.other;
  if (domainTotal === 0 && patterns.length > 0) {
    for (const p of patterns) {
      if (p.domain === "security") domains.security += p.count;
      else if (p.domain === "architecture") domains.architecture += p.count;
      else domains.other += p.count;
    }
  }

  // Security / Fix-ready first, then architecture, then the rest
  const kindRank: Record<MemoryAttentionKind, number> = {
    security: 0,
    architecture: 1,
    maintenance: 2,
    other: 3,
  };
  attention.sort((a, b) => {
    const byKind = kindRank[a.kind] - kindRank[b.kind];
    if (byKind !== 0) return byKind;
    if (a.requiresManualAction !== b.requiresManualAction) {
      return a.requiresManualAction ? -1 : 1;
    }
    return a.repoLabel.localeCompare(b.repoLabel);
  });

  return {
    stream: overviewCompose.stream,
    patterns,
    domains,
    attention,
    coverage: {
      repos: repositories.length,
      protected: repositories.filter((r) => r.installState === "enforced")
        .length,
      needsAttention: repositories.filter((r) => r.attention !== "none")
        .length,
      openFindings,
      securityFindings,
      correctReady,
    },
  };
}
