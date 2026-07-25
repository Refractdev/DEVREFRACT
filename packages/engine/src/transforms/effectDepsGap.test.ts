import { describe, expect, it } from "vitest";
import { transformEffectDepsGap } from "./effectDepsGap.js";

describe("transformEffectDepsGap", () => {
  it("adds a dependency array when missing", () => {
    const file = `import { useEffect, useState } from "react";
export function ProfilePanel({ userId }: { userId: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(\`user:\${userId}\`);
  });
  return <span>{label}</span>;
}
`;
    const result = transformEffectDepsGap(
      { "UserViews.tsx": file },
      "UserViews.tsx",
      4,
      ["userId"],
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("[userId]");
    expect(result!.patchUnified).toContain("UserViews.tsx");
  });

  it("adds deps for useLayoutEffect when missing", () => {
    const file = `import { useLayoutEffect, useState } from "react";
export function Measure({ id }: { id: string }) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    setW(id.length);
  });
  return <span>{w}</span>;
}
`;
    const result = transformEffectDepsGap(
      { "Measure.tsx": file },
      "Measure.tsx",
      4,
      ["id"],
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("[id]");
  });

  it("refuses when deps argument is not an array literal", () => {
    const file = `import { useEffect } from "react";
const DEPS = ["id"] as const;
export function Bad({ id }: { id: string }) {
  useEffect(() => {
    console.log(id);
  }, DEPS);
  return null;
}
`;
    const result = transformEffectDepsGap(
      { "Bad.tsx": file },
      "Bad.tsx",
      4,
      ["id"],
    );
    expect(result).toBeNull();
  });
});
