import { describe, expect, it } from "vitest";
import { detectStateExplosion } from "../detection/stateExplosion.js";
import { parseFileMap } from "../parsing/index.js";
import { computeProvenImprovement } from "../validation/improvement.js";
import { transformLayerImportShim } from "./layerImportShim.js";
import { transformPropDrilling } from "./propDrilling.js";
import { transformStateExplosion } from "./stateExplosion.js";
import { runSignatureTransform } from "./index.js";

describe("0.16 structural transforms", () => {
  it("state_explosion treats void-only as write-only", () => {
    const files = {
      "Dash.tsx": `import { useState } from "react";
export function Dash() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [d, setD] = useState(0);
  const [draft, setDraft] = useState("x");
  void draft;
  return <button onClick={() => { setA(1); setB(1); setC(1); setD(1); setDraft("y"); }}>{a+b+c+d}</button>;
}
`,
    };
    const parsed = parseFileMap(files);
    const cands = detectStateExplosion(parsed.files);
    expect(cands[0]?.details?.writeOnlyStates?.some((w) => w.stateName === "draft")).toBe(
      true,
    );
    const out = transformStateExplosion(files, cands[0]!);
    expect(out?.newContent).toContain("draftRef");
  });

  it("state_explosion extracts contiguous hooks into local hook", () => {
    const files = {
      "App.tsx": `import { useState } from "react";
export function App() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [d, setD] = useState(0);
  const [e, setE] = useState(0);
  return <span>{a+b+c+d+e}</span>;
}
`,
    };
    const out = runSignatureTransform("state_explosion", files, {
      detectorId: "stateExplosion",
      filePath: "App.tsx",
      startLine: 2,
      endLine: 9,
      localKey: "App:5",
      details: { useStateCount: 5 },
    });
    expect(out).not.toBeNull();
    expect(out!.newContent).toContain("useAppLocalState");
    expect(out!.newContent).toContain("const { a, setA, b, setB");
  });

  it("prop_drilling multi-child shared context", () => {
    const parent = `import React from "react";
import { A } from "./A";
import { B } from "./B";
export function Shell({ u, c, t, f, onF }: { u: number; c: number; t: number; f: number; onF: () => void }) {
  return (
    <div>
      <A u={u} c={c} t={t} f={f} onF={onF} />
      <B u={u} c={c} t={t} f={f} onF={onF} />
    </div>
  );
}
`;
    const a = `export function A({ u, c, t, f, onF }: { u: number; c: number; t: number; f: number; onF: () => void }) {
  return <span>{u+c+t+f}</span>;
}
`;
    const b = `export function B({ u, c, t, f, onF }: { u: number; c: number; t: number; f: number; onF: () => void }) {
  return <button onClick={onF}>{u+c+t+f}</button>;
}
`;
    const result = transformPropDrilling(
      { "Shell.tsx": parent, "A.tsx": a, "B.tsx": b },
      {
        detectorId: "propDrilling",
        filePath: "Shell.tsx",
        startLine: 4,
        endLine: 12,
        localKey: "Shell",
        details: { forwardedProps: ["u", "c", "t", "f", "onF"] },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("ShellContext.Provider");
    expect(result!.files?.length).toBeGreaterThanOrEqual(2);
  });

  it("layer_violation creates services facade when none exists", () => {
    const files = {
      "src/pages/Page.tsx": `import { getJson } from "../api/client";
export function Page() { void getJson; return null; }
`,
      "src/api/client.ts": `export async function getJson(path: string) { return fetch(path); }
`,
    };
    const result = transformLayerImportShim(files, {
      detectorId: "layerViolation",
      filePath: "src/pages/Page.tsx",
      startLine: 1,
      endLine: 1,
      localKey: "import:src/api/client.ts",
    });
    expect(result).not.toBeNull();
    expect("files" in result! && result!.files?.some((f) => f.path.includes("/services/"))).toBe(
      true,
    );
  });

  it("provenImprovement accepts prop_drilling with extraPaths", () => {
    expect(
      computeProvenImprovement({
        signatureId: "prop_drilling",
        filePath: "Shell.tsx",
        startLine: 4,
        beforeSignatureCount: 1,
        afterSignatureCount: 1,
        afterAnalysis: {
          instances: [
            {
              signatureId: "prop_drilling",
              filePath: "Shell.tsx",
              startLine: 4,
            } as never,
          ],
        },
        extraPaths: ["A.tsx"],
      }),
    ).toBe(true);
  });
});
