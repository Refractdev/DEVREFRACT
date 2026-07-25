import { describe, expect, it } from "vitest";
import { analyzeHead } from "../index.js";
import { detectEffectNoDeps } from "./effectNoDeps.js";
import { parseFileMap } from "../parsing/index.js";

describe("detectEffectNoDeps trust", () => {
  it("does not treat type-assertion property names as missing deps", () => {
    const file = `import { useEffect, useState } from "react";
export function useThingData(id: string) {
  const [label, setLabel] = useState("…");
  useEffect(() => {
    let cancelled = false;
    fetch(\`/api/thing/\${id}\`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setLabel(String((data as { name?: string })?.name ?? id));
      });
    return () => {
      cancelled = true;
    };
  }, [id]);
  return { label };
}
`;
    const parsed = parseFileMap({ "useThingData.ts": file });
    const cands = detectEffectNoDeps(parsed.files);
    expect(cands).toEqual([]);

    const result = analyzeHead({
      files: { "src/hooks/useThingData.ts": file },
      context: {
        analysisRunId: "run",
        repositoryId: "repo",
        pullRequestId: "pr",
        commitSha: "abc",
      },
    });
    const bad = result.corrections.find(
      (c) =>
        c.audit?.signatureId === "effect_deps_gap" &&
        c.patchUnified.includes("name"),
    );
    expect(bad).toBeUndefined();
    expect(
      result.instances.filter((i) => i.signatureId === "effect_deps_gap"),
    ).toEqual([]);
  });

  it("still flags real missing value deps", () => {
    const file = `import { useEffect, useState } from "react";
export function ProfilePanel({ userId }: { userId: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(\`user:\${userId}\`);
  });
  return <span>{label}</span>;
}
`;
    const parsed = parseFileMap({ "Profile.tsx": file });
    const cands = detectEffectNoDeps(parsed.files);
    expect(cands.length).toBe(1);
    expect(cands[0]!.details?.missingDeps).toEqual(["userId"]);
  });
});
