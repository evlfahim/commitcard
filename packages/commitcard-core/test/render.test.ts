import { describe, it, expect } from "vitest";
import { renderMarkdown, renderSvg, renderPng } from "../src/render.js";
import { buildCard } from "../src/card.js";
import type { CommitInfo } from "../src/git.js";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const commit: CommitInfo = {
  sha: "abc123", shortSha: "abc1234", author: "Tester", email: "t@example.com",
  date: "2026-12-01T00:00:00Z", subject: "feat: add thing",
  body: "Why: because it helps\nWhat: adds the thing\nProof: tests pass #42",
  insertions: 10, deletions: 2,
  files: [{ path: "a.ts", insertions: 10, deletions: 2, binary: false }],
};

describe("render", () => {
  it("renders markdown with sections", () => {
    const md = renderMarkdown(buildCard(commit));
    expect(md).toContain("### Why");
    expect(md).toContain("### What");
    expect(md).toContain("### Proof");
    expect(md).toContain("abc1234");
  });
  it("renders svg with escaped content", () => {
    const svg = renderSvg(buildCard(commit));
    expect(svg).toContain("<svg");
    expect(svg).toContain("WHY");
    expect(svg).toContain("PROOF");
  });
  it("renders png via sharp", async () => {
    const dir = mkdtempSync(join(tmpdir(), "commitcard-"));
    try {
      const out = join(dir, "card.png");
      await renderPng(buildCard(commit), out);
      expect(existsSync(out)).toBe(true);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
