import { describe, expect, it } from "vitest";
import { transformEffectLeak } from "./effectLeak.js";

describe("transformEffectLeak", () => {
  it("adds clearInterval cleanup before effect close", () => {
    const files = {
      "Ticker.tsx": `import { useEffect, useState } from "react";
export function Ticker() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 1000);
  }, []);
  return <span>{n}</span>;
}
`,
    };
    const result = transformEffectLeak(files, {
      detectorId: "effectLeak",
      filePath: "Ticker.tsx",
      startLine: 4,
      endLine: 6,
      localKey: "useEffect:setInterval:id",
      details: {
        effectLeak: { kind: "setInterval", bindingName: "id" },
      },
    });
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("return () => clearInterval(id)");
  });
});
