import { describe, expect, it } from "vitest";
import { buildBotCommitTreeEntries, type BotCommitFile } from "./botCommit.js";

describe("buildBotCommitTreeEntries", () => {
  it("emits sha: null for deletes and blob shas for creates/modifies", () => {
    const files: BotCommitFile[] = [
      { path: "src/domain/x.ts", content: "export const x = 1;\n", kind: "create" },
      { path: "src/a.ts", content: 'import { x } from "./domain/x";\n', kind: "modify" },
      { path: "src/utils/x.ts", kind: "delete" },
    ];
    const shas = new Map([
      ["src/domain/x.ts", "sha_create"],
      ["src/a.ts", "sha_mod"],
    ]);
    const tree = buildBotCommitTreeEntries(files, shas);
    expect(tree).toEqual([
      {
        path: "src/domain/x.ts",
        mode: "100644",
        type: "blob",
        sha: "sha_create",
      },
      {
        path: "src/a.ts",
        mode: "100644",
        type: "blob",
        sha: "sha_mod",
      },
      {
        path: "src/utils/x.ts",
        mode: "100644",
        type: "blob",
        sha: null,
      },
    ]);
  });
});
