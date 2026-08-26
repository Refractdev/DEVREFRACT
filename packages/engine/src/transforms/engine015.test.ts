import { describe, expect, it } from "vitest";
import { computeProvenImprovement } from "../validation/improvement.js";
import { transformDeadState } from "./deadState.js";
import { transformMissingErrorBoundary } from "./missingErrorBoundary.js";
import { transformPropDrilling } from "./propDrilling.js";
import { applyWriteOnlyStateRewrite } from "./writeOnlyState.js";
import { TRANSFORM_REGISTRY } from "./index.js";

describe("computeProvenImprovement", () => {
  it("accepts partial state_explosion when actionable hooks were targeted", () => {
    expect(
      computeProvenImprovement({
        signatureId: "state_explosion",
        filePath: "A.tsx",
        startLine: 5,
        candidateDetails: {
          writeOnlyStates: [{ startLine: 5, stateName: "n", setterName: "setN" }],
        },
        beforeSignatureCount: 1,
        afterSignatureCount: 1,
        afterAnalysis: { instances: [{ signatureId: "state_explosion", filePath: "A.tsx", startLine: 5 } as never] },
      }),
    ).toBe(true);
  });
});

describe("write-only dead_state bridge", () => {
  it("rewrites write-only useState to useRef", () => {
    const file = `import { useState } from "react";
export function P07() {
  const [draftBanner, setDraftBanner] = useState("x");
  void draftBanner;
  return <button onClick={() => setDraftBanner("y")}>go</button>;
}
`;
    const result = transformDeadState(
      { "P07.tsx": file },
      {
        detectorId: "deadState",
        filePath: "P07.tsx",
        startLine: 3,
        endLine: 3,
        localKey: "draftBanner",
        details: {
          deadState: {
            stateName: "draftBanner",
            setterName: "setDraftBanner",
            setterUnused: false,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("useRef");
    expect(result!.newContent).toContain("draftBannerRef.current");
    expect(result!.newContent).not.toContain("setDraftBanner");
  });

  it("applyWriteOnlyStateRewrite handles functional updater without prev read", () => {
    const file = `import { useState } from "react";
export function X() {
  const [n, setN] = useState(0);
  void n;
  setN(() => 42);
  return null;
}
`;
    const out = applyWriteOnlyStateRewrite("X.tsx", file, [
      { startLine: 3, stateName: "n", setterName: "setN" },
    ]);
    expect(out).not.toBeNull();
    expect(out!.newContent).toContain("nRef.current = 42");
  });
});

describe("transformMissingErrorBoundary", () => {
  it("creates ErrorBoundary and wraps App", () => {
    const app = `export function App() {
  return <main>hi</main>;
}
`;
    const result = transformMissingErrorBoundary(
      { "App.tsx": app },
      {
        detectorId: "missingErrorBoundary",
        filePath: "App.tsx",
        startLine: 1,
        endLine: 3,
        localKey: "App",
      },
    );
    expect(result).not.toBeNull();
    expect(result!.files?.some((f) => f.path.endsWith("ErrorBoundary.tsx"))).toBe(
      true,
    );
    expect(result!.newContent).toContain("<ErrorBoundary>");
    expect(result!.newContent).toMatch(
      /import\s*\{\s*ErrorBoundary\s*\}\s*from/,
    );
  });

  it("wraps the inner of a parenthesized return and still adds the import", () => {
    const app = `export function App() {
  return (
    <main>hi</main>
  );
}
`;
    const result = transformMissingErrorBoundary(
      { "App.tsx": app },
      {
        detectorId: "missingErrorBoundary",
        filePath: "App.tsx",
        startLine: 1,
        endLine: 5,
        localKey: "App",
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toMatch(
      /import\s*\{\s*ErrorBoundary\s*\}\s*from/,
    );
    expect(result!.newContent).toContain("<ErrorBoundary>");
    expect(result!.newContent).toContain("<main>hi</main>");
    expect(result!.newContent).not.toMatch(
      /<ErrorBoundary>\s*\(\s*<main>/,
    );
  });
});

describe("transformPropDrilling", () => {
  it("introduces context for single-child forwarded props", () => {
    const parent = `import React from "react";
import { Leaf } from "./Leaf";

export function Middle({ a, b, c, d }: { a: number; b: number; c: number; d: number }) {
  return <Leaf a={a} b={b} c={c} d={d} />;
}
`;
    const child = `export function Leaf({ a, b, c, d }: { a: number; b: number; c: number; d: number }) {
  return <span>{a + b + c + d}</span>;
}
`;
    const result = transformPropDrilling(
      { "Middle.tsx": parent, "Leaf.tsx": child },
      {
        detectorId: "propDrilling",
        filePath: "Middle.tsx",
        startLine: 4,
        endLine: 6,
        localKey: "Middle",
        details: { forwardedProps: ["a", "b", "c", "d"] },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("MiddleContext");
    expect(result!.newContent).toContain("MiddleContext.Provider");
    expect(result!.files?.length).toBe(2);
    const leaf = result!.files!.find((f) => f.path === "Leaf.tsx");
    expect(leaf?.newContent).toContain("useContext(MiddleContext)");
  });
});

describe("TRANSFORM_REGISTRY", () => {
  it("registers Correct signatures including structural 0.16 paths", () => {
    expect(Object.keys(TRANSFORM_REGISTRY).sort()).toEqual(
      [
        "business_logic_in_ui",
        "dead_state",
        "duplicate_logic",
        "effect_deps_gap",
        "effect_leak",
        "fetch_in_component",
        "layer_violation",
        "missing_error_boundary",
        "missing_timeout",
        "prop_drilling",
        "state_explosion",
      ].sort(),
    );
  });
});
