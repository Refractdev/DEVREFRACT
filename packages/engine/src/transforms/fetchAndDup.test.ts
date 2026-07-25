import { describe, expect, it } from "vitest";
import { transformDuplicateLogic } from "./duplicateLogic.js";
import { transformDuplicateLogicMultiFile } from "./duplicateLogicMultiFile.js";
import { transformFetchInComponent } from "./fetchInComponent.js";
import { transformFetchToService } from "./fetchToService.js";
import { transformBusinessLogicInUi } from "./businessLogicInUi.js";
import { runSignatureTransform } from "./index.js";

describe("transformDuplicateLogic", () => {
  it("rewrites same-module duplicate to forwarder", () => {
    const file = `export function formatMoney(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return \`$\${dollars}\`;
  return \`\${dollars} \${currency}\`;
}

export function formatMoneyAlias(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return \`$\${dollars}\`;
  return \`\${dollars} \${currency}\`;
}
`;
    const result = transformDuplicateLogic(
      { "money.ts": file },
      {
        detectorId: "duplicateLogic",
        filePath: "money.ts",
        startLine: 7,
        endLine: 11,
        localKey: "x",
        details: {
          sameModule: true,
          isPure: true,
          duplicateOf: { filePath: "money.ts", name: "formatMoney" },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("return formatMoney(");
  });

  it("refuses impure duplicates", () => {
    const result = transformDuplicateLogic(
      { "a.ts": "export function a(){ return 1; }" },
      {
        detectorId: "duplicateLogic",
        filePath: "a.ts",
        startLine: 1,
        endLine: 1,
        localKey: "x",
        details: {
          sameModule: true,
          isPure: false,
          duplicateOf: { filePath: "a.ts", name: "b" },
        },
      },
    );
    expect(result).toBeNull();
  });

  it("multi-file extract uses alternate path when shared exists", () => {
    const body = `export function formatMoney(cents: number, currency = "USD"): string {
  const dollars = (cents / 100).toFixed(2);
  if (currency === "USD") return \`$\${dollars}\`;
  return \`\${dollars} \${currency}\`;
}
`;
    const result = transformDuplicateLogicMultiFile(
      {
        "src/a/money.ts": body,
        "src/b/money.ts": body.replace(
          "function formatMoney",
          "function formatMoneyCopy",
        ),
        "src/_shared/formatMoney.ts": "// occupied\n",
      },
      {
        detectorId: "duplicateLogic",
        filePath: "src/b/money.ts",
        startLine: 1,
        endLine: 5,
        localKey: "x",
        details: {
          sameModule: false,
          isPure: true,
          duplicateOf: { filePath: "src/a/money.ts", name: "formatMoney" },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.files.some((f) => f.path.includes("formatMoney_2"))).toBe(
      true,
    );
  });
});

describe("transformFetchInComponent", () => {
  it("extracts useEffect fetch into same-file hook", () => {
    const file = `import { useEffect, useState } from "react";

export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);

  useEffect(() => {
    fetch(\`/api/products/\${productId}\`)
      .then((r) => r.json())
      .then((data: { title: string }) => setTitle(data.title));
  }, [productId]);

  return <div>{title ?? "…"}</div>;
}
`;
    const result = transformFetchInComponent(
      { "ProductTeaser.tsx": file },
      {
        detectorId: "apiInComponent",
        filePath: "ProductTeaser.tsx",
        startLine: 6,
        endLine: 6,
        localKey: "fetch",
        details: {
          fetchInComponent: {
            extractable: true,
            componentName: "ProductTeaser",
            effectStartLine: 6,
            preservesDeps: true,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("function useProductTeaserData");
  });

  it("refuses when deps are not a static array", () => {
    const file = `import { useEffect, useState } from "react";
export function Bad({ id }: { id: string }) {
  const [v, setV] = useState("");
  const extra = ["x"];
  useEffect(() => {
    fetch("/api/" + id).then(r => r.json()).then(d => setV(d.v));
  }, [id, ...extra]);
  return <span>{v}</span>;
}
`;
    const result = transformFetchInComponent(
      { "Bad.tsx": file },
      {
        detectorId: "apiInComponent",
        filePath: "Bad.tsx",
        startLine: 6,
        endLine: 6,
        localKey: "fetch",
        details: {
          fetchInComponent: {
            extractable: true,
            componentName: "Bad",
            effectStartLine: 5,
            dynamicDeps: true,
          },
        },
      },
    );
    expect(result).toBeNull();
  });
});

describe("transformFetchToService — packaging widen", () => {
  it("extracts axios.get into service module", () => {
    const file = `import { useEffect, useState } from "react";
import axios from "axios";

export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);

  useEffect(() => {
    axios.get(\`/api/products/\${productId}\`).then((r) => setTitle(r.data.title));
  }, [productId]);

  return <div>{title ?? "…"}</div>;
}
`;
    const result = transformFetchToService(
      { "src/ProductTeaser.tsx": file },
      {
        detectorId: "apiInComponent",
        filePath: "src/ProductTeaser.tsx",
        startLine: 8,
        endLine: 8,
        localKey: "axios",
        details: {
          fetchInComponent: {
            extractable: true,
            componentName: "ProductTeaser",
            effectStartLine: 7,
            preservesDeps: true,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.files.some((f) => f.path.includes("ProductTeaserApi"))).toBe(
      true,
    );
    expect(
      result!.files.find((f) => f.kind === "create")!.newContent,
    ).toContain("axios.get");
  });

  it("uses alternate service path when default exists", () => {
    const file = `import { useEffect, useState } from "react";
export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    fetch(\`/api/products/\${productId}\`).then((r) => r.json()).then((d) => setTitle(d.title));
  }, [productId]);
  return <div>{title}</div>;
}
`;
    const result = transformFetchToService(
      {
        "src/ProductTeaser.tsx": file,
        "src/services/ProductTeaserApi.ts": "// exists\n",
      },
      {
        detectorId: "apiInComponent",
        filePath: "src/ProductTeaser.tsx",
        startLine: 5,
        endLine: 5,
        localKey: "fetch",
        details: {
          fetchInComponent: {
            extractable: true,
            componentName: "ProductTeaser",
            effectStartLine: 4,
            preservesDeps: true,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(
      result!.files.some((f) => f.path.includes("ProductTeaserApi_2")),
    ).toBe(true);
  });

  it("extracts service despite dynamicDeps", () => {
    const file = `import { useEffect, useState } from "react";
export function ProductTeaser({ productId }: { productId: string }) {
  const [title, setTitle] = useState<string | null>(null);
  useEffect(() => {
    fetch(\`/api/products/\${productId}\`).then((r) => r.json()).then((d) => setTitle(d.title));
  }, [productId, Math.random()]);
  return <div>{title}</div>;
}
`;
    const result = transformFetchToService(
      { "src/ProductTeaser.tsx": file },
      {
        detectorId: "apiInComponent",
        filePath: "src/ProductTeaser.tsx",
        startLine: 5,
        endLine: 5,
        localKey: "fetch",
        details: {
          fetchInComponent: {
            extractable: false,
            componentName: "ProductTeaser",
            effectStartLine: 4,
            dynamicDeps: true,
            preservesDeps: false,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.files.some((f) => f.path.includes("services/"))).toBe(true);
  });

  it("extracts handler/render fetch at candidate line without effect", () => {
    const file = `export function BuyButton() {
  function onClick() {
    fetch("/api/buy", { method: "POST" });
  }
  return <button onClick={onClick}>Buy</button>;
}
`;
    const result = transformFetchToService(
      { "src/BuyButton.tsx": file },
      {
        detectorId: "apiInComponent",
        filePath: "src/BuyButton.tsx",
        startLine: 3,
        endLine: 3,
        localKey: "fetch",
        details: {
          fetchInComponent: {
            extractable: false,
            componentName: "BuyButton",
            dynamicDeps: true,
          },
        },
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("fetchBuyButtonData");
    expect(result!.files.some((f) => f.kind === "create")).toBe(true);
  });
});

describe("transformBusinessLogicInUi", () => {
  it("extracts nested pure helpers into domain module", () => {
    const file = `export function PriceCard({ price, tax, discount }: { price: number; tax: number; discount: number }) {
  function computeFinal(p: number, t: number, d: number) {
    const withTax = p + p * t;
    const after = withTax - withTax * d;
    if (after < 0) return 0;
    if (after > 1_000_000) return 1_000_000;
    return after / 1;
  }
  const total = computeFinal(price, tax, discount);
  return <div>{total}</div>;
}
`;
    const result = transformBusinessLogicInUi(
      { "src/components/PriceCard.tsx": file },
      {
        detectorId: "businessLogicInUi",
        filePath: "src/components/PriceCard.tsx",
        startLine: 1,
        endLine: 12,
        localKey: "PriceCard",
      },
    );
    expect(result).not.toBeNull();
    expect(
      result!.files.some((f) => f.path.includes("domain/PriceCardLogic")),
    ).toBe(true);
    expect(result!.newContent).toContain("import { computeFinal }");
    expect(result!.newContent).not.toContain("function computeFinal");
  });

  it("extracts const-arrow helpers into domain module", () => {
    const file = `export function PriceCard({ price, tax, discount }: { price: number; tax: number; discount: number }) {
  const computeFinal = (p: number, t: number, d: number) => {
    const withTax = p + p * t;
    const after = withTax - withTax * d;
    if (after < 0) return 0;
    if (after > 1_000_000) return 1_000_000;
    return after / 1;
  };
  return <div>{computeFinal(price, tax, discount)}</div>;
}
`;
    const result = transformBusinessLogicInUi(
      { "src/components/PriceCard.tsx": file },
      {
        detectorId: "businessLogicInUi",
        filePath: "src/components/PriceCard.tsx",
        startLine: 1,
        endLine: 12,
        localKey: "PriceCard",
      },
    );
    expect(result).not.toBeNull();
    expect(result!.newContent).toContain("import { computeFinal }");
    expect(result!.newContent).not.toContain("const computeFinal");
    expect(
      result!.files.find((f) => f.kind === "create")!.newContent,
    ).toContain("export function computeFinal");
  });

  it("is registered for business_logic_in_ui", () => {
    const file = `export function PriceCard({ price, tax, discount }: { price: number; tax: number; discount: number }) {
  function computeFinal(p: number, t: number, d: number) {
    const withTax = p + p * t;
    const after = withTax - withTax * d;
    if (after < 0) return 0;
    if (after > 1_000_000) return 1_000_000;
    return after / 1;
  }
  return <div>{computeFinal(price, tax, discount)}</div>;
}
`;
    const result = runSignatureTransform(
      "business_logic_in_ui",
      { "src/components/PriceCard.tsx": file },
      {
        detectorId: "businessLogicInUi",
        filePath: "src/components/PriceCard.tsx",
        startLine: 1,
        endLine: 12,
        localKey: "PriceCard",
      },
    );
    expect(result).not.toBeNull();
    expect(result!.files?.length).toBeGreaterThan(1);
  });
});
