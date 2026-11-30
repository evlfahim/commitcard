import { describe, it, expect } from "vitest";
import { lintCommit } from "../src/lint.js";
import type { CommitInfo } from "../src/git.js";

function makeCommit(overrides: Partial<CommitInfo> = {}): CommitInfo {
  return {
    sha: "abc123",
    shortSha: "abc123",
    author: "Test",
    email: "t@example.com",
    date: "2026-01-01T00:00:00.000Z",
    subject: "feat: add linter",
    body: "Why: need lint\nWhat: add lint.ts\nProof: tests pass\nRefs #42",
    files: [],
    insertions: 10,
    deletions: 2,
    ...overrides,
  };
}

describe("lintCommit", () => {
  it("scores a well-structured commit highly", () => {
    const r = lintCommit(makeCommit());
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.issues.filter((i) => i.severity === "error")).toHaveLength(0);
  });

  it("flags missing why/proof and missing issue ref", () => {
    const r = lintCommit(makeCommit({ subject: "update stuff", body: "did stuff" }));
    const rules = r.issues.map((i) => i.rule);
    expect(rules).toContain("missing-why");
    expect(rules).toContain("missing-proof");
    expect(rules).toContain("missing-issue-ref");
    expect(rules).toContain("missing-type-prefix");
    expect(r.score).toBeLessThan(70);
  });

  it("flags long subject and thin body", () => {
    const r = lintCommit(makeCommit({ subject: "feat: " + "x".repeat(80), body: "short" }));
    const rules = r.issues.map((i) => i.rule);
    expect(rules).toContain("subject-too-long");
    expect(rules).toContain("thin-body");
  });
});
