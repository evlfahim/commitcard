import { describe, it, expect } from "vitest";
import { parseCommit } from "../src/index.js";

const RAW = `abc123def456\nJane Doe\njane@example.com\n1735689600\nfeat: add card generator\n\nWhy: commits should be readable\n\nWhat: adds the generator\n\nProof: tests pass\n===COMMITCARD_END===
3\t1\tsrc/card.ts
2\t0\tsrc/git.ts
-\t-\tassets/logo.png
`;

describe("parseCommit", () => {
  it("parses message, author, date", () => {
    const c = parseCommit(RAW, "abc123");
    expect(c.sha).toBe("abc123def456");
    expect(c.shortSha).toBe("abc123d");
    expect(c.author).toBe("Jane Doe");
    expect(c.email).toBe("jane@example.com");
    expect(c.date).toBe(new Date(1735689600 * 1000).toISOString());
    expect(c.subject).toBe("feat: add card generator");
    expect(c.body).toContain("Why: commits should be readable");
  });

  it("parses numstat files and totals", () => {
    const c = parseCommit(RAW, "abc123");
    expect(c.files).toHaveLength(3);
    expect(c.files[0]).toMatchObject({ path: "src/card.ts", insertions: 3, deletions: 1 });
    expect(c.files[2]).toMatchObject({ path: "assets/logo.png", binary: true });
    expect(c.insertions).toBe(5);
    expect(c.deletions).toBe(1);
  });
});

describe("readCommit errors", () => {
  it("throws CommitError with friendly message for bad sha", async () => {
    const { readCommit, CommitError } = await import("../src/git.js");
    await expect(readCommit("deadbeefdeadbeefdeadbeefdeadbeefdeadbeef")).rejects.toThrow(CommitError);
    await expect(readCommit("deadbeefdeadbeefdeadbeefdeadbeefdeadbeef")).rejects.toThrow(/commit not found/);
  });
});
