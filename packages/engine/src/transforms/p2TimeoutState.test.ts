import { describe, expect, it } from "vitest";
import { transformMissingTimeout } from "./missingTimeout.js";
import { transformStateExplosion } from "./stateExplosion.js";
import { runSignatureTransform } from "./index.js";

describe("transformMissingTimeout", () => {
  it("injects AbortController + signal + cleanup for fetch in useEffect", () => {
    const file = `import { useEffect, useState } from "react";

export function Product({ id }: { id: string }) {
  const [title, setTitle] = useState("");
  useEffect(() => {
    fetch(\`/api/\${id}\`)
      .then((r) => r.json())
      .then((d) => setTitle(d.title));
  }, [id]);
  return <div>{title}</div>;
}
`;
    const result = transformMissingTimeout(
      { "Product.tsx": file },
      {
        detectorId: "missingTimeout",
        filePath: "Product.tsx",
        startLine: 6,
        endLine: 6,
        localKey: "effect-fetch:5",
        details: {
          missingTimeout: {
            lifecycle: "useEffect",
            hasAbortController: false,
            hasCleanupAbort: false,
            requestSnippet: "fetch(...)",
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("new AbortController()");
    expect(result!.newContent).toContain("signal: controller.signal");
    expect(result!.newContent).toContain("controller.abort()");
  });

  it("merges signal into existing fetch init object", () => {
    const file = `import { useEffect } from "react";
export function Box() {
  useEffect(() => {
    fetch("/api/x", { headers: { a: "1" } });
  }, []);
  return null;
}
`;
    const result = transformMissingTimeout(
      { "Box.tsx": file },
      {
        detectorId: "missingTimeout",
        filePath: "Box.tsx",
        startLine: 4,
        endLine: 4,
        localKey: "x",
        details: {
          missingTimeout: {
            lifecycle: "useEffect",
            hasAbortController: false,
            hasCleanupAbort: false,
            requestSnippet: "fetch",
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("headers:");
    expect(result!.newContent).toContain("signal: controller.signal");
  });

  it("is registered on missing_timeout", () => {
    const file = `import { useEffect } from "react";
export function Box() {
  useEffect(() => {
    fetch("/api/x");
  }, []);
  return null;
}
`;
    const result = runSignatureTransform(
      "missing_timeout",
      { "Box.tsx": file },
      {
        detectorId: "missingTimeout",
        filePath: "Box.tsx",
        startLine: 4,
        endLine: 4,
        localKey: "x",
        details: {
          missingTimeout: {
            lifecycle: "useEffect",
            hasAbortController: false,
            hasCleanupAbort: false,
            requestSnippet: "fetch",
          },
        },
      },
    );
    expect(result).not.toBeNull();
  });

  it("merges abort into existing cleanup return", () => {
    const file = `import { useEffect } from "react";
export function Box() {
  useEffect(() => {
    fetch("/api/x");
    return () => {
      console.log("leave");
    };
  }, []);
  return null;
}
`;
    const result = transformMissingTimeout(
      { "Box.tsx": file },
      {
        detectorId: "missingTimeout",
        filePath: "Box.tsx",
        startLine: 4,
        endLine: 4,
        localKey: "x",
        details: {
          missingTimeout: {
            lifecycle: "useEffect",
            hasAbortController: false,
            hasCleanupAbort: false,
            requestSnippet: "fetch",
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("new AbortController()");
    expect(result!.newContent).toContain("controller.abort()");
    expect(result!.newContent).toContain('console.log("leave")');
    // Should not invent a second cleanup return
    expect(result!.newContent.match(/return\s*\(\)\s*=>/g)?.length).toBe(1);
  });
});

describe("transformStateExplosion", () => {
  it("removes fully unused useState hooks only", () => {
    const file = `import { useState } from "react";

export function Fat() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [d, setD] = useState(0);
  const [e, setE] = useState(0);
  const [orphan, setOrphan] = useState(0);
  return <div>{a + b + c + d + e}</div>;
}
`;
    const result = transformStateExplosion(
      { "Fat.tsx": file },
      {
        detectorId: "stateExplosion",
        filePath: "Fat.tsx",
        startLine: 3,
        endLine: 11,
        localKey: "Fat:6",
        details: {
          useStateCount: 6,
          removableDeadStates: [
            { startLine: 9, stateName: "orphan", setterName: "setOrphan" },
          ],
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).not.toContain("orphan");
    expect(result!.newContent).toContain("const [a, setA]");
  });

  it("rewrites write-only useState to useRef", () => {
    const file = `import { useState } from "react";

export function Fat() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [c, setC] = useState(0);
  const [d, setD] = useState(0);
  const [e, setE] = useState(0);
  const [log, setLog] = useState(0);
  setLog(1);
  return <div>{a + b + c + d + e}</div>;
}
`;
    const result = transformStateExplosion(
      { "Fat.tsx": file },
      {
        detectorId: "stateExplosion",
        filePath: "Fat.tsx",
        startLine: 3,
        endLine: 12,
        localKey: "Fat:6",
        details: {
          useStateCount: 6,
          writeOnlyStates: [
            { startLine: 9, stateName: "log", setterName: "setLog" },
          ],
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("useRef");
    expect(result!.newContent).toContain("logRef.current = 1");
    expect(result!.newContent).not.toContain("setLog");
    expect(result!.newContent).not.toContain("useState(0);\n  setLog");
  });

  it("refuses when no removable dead states", () => {
    const result = transformStateExplosion(
      { "Fat.tsx": "export function Fat() { return null; }" },
      {
        detectorId: "stateExplosion",
        filePath: "Fat.tsx",
        startLine: 1,
        endLine: 1,
        localKey: "Fat:5",
        details: { useStateCount: 5, removableDeadStates: [] },
      },
    );
    expect(result).toBeNull();
  });
});
