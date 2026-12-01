import { describe, it, expect } from "vitest";
import { buildCard } from "../src/index.js";
import type { CommitInfo } from "../src/index.js";

function makeCommit(overrides: Partial<CommitInfo> = {}): CommitInfo {
  return {
    sha: "abc123def456", shortSha: "abc123d", author: "Jane", email: "j@x.com",
    date: "2026-01-01T00:00:00.000Z", subject: "feat: add card generator",
    body: "", files: [{ path: "src/card.ts", insertions: 10, deletions: 2, binary: false }],
    insertions: 10, deletions: 2, ...overrides,
  };
}

describe("buildCard", () => {
  it("extracts structured why/what/proof sections", () => {
    const c = makeCommit({ body: "Why: commits should be readable\n\nWhat: adds the generator\n\nProof: tests pass\n- CI green" });
    const card = buildCard(c);
    expect(card.why).toContain("commits should be readable");
    expect(card.what).toContain("adds the generator");
    expect(card.proof.some((p) => p.includes("tests pass"))).toBe(true);
    expect(card.proof.some((p) => p.includes("CI green"))).toBe(true);
  });

  it("falls back when message lacks structure", () => {
    const card = buildCard(makeCommit({ body: "" }));
    expect(card.why).toContain("No structured Why section");
    expect(card.why).toContain("feat: add card generator");
    expect(card.what).toContain("src/card.ts");
    expect(card.proof.some((p) => p.includes("+10/-2"))).toBe(true);
  });

  it("always includes diff stats and issue refs in proof", () => {
    const c = makeCommit({ body: "Why: x\n\nWhat: y\n\nProof: done\n\nRefs #42" });
    const card = buildCard(c);
    expect(card.proof.some((p) => p.includes("+10/-2"))).toBe(true);
    expect(card.proof.some((p) => p.includes("#42"))).toBe(true);
  });
});
