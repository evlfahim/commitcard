import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readCommit, buildCard, renderMarkdown } from "../src/index.js";

const git = promisify(execFile);

async function run(cwd: string, args: string[]) {
  await git("git", args, { cwd });
}

let dir: string;
let structuredSha: string;
let unstructuredSha: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "commitcard-fixtures-"));
  await run(dir, ["init", "-q"]);
  await run(dir, ["config", "user.email", "fixture@example.com"]);
  await run(dir, ["config", "user.name", "Fixture Bot"]);
  await run(dir, ["config", "commit.gpgsign", "false"]);

  await writeFile(join(dir, "a.txt"), "one\n");
  await run(dir, ["add", "."]);
  await run(dir, ["commit", "-q", "-m", "feat: add structured fixture\n\nWhy: prove structured extraction\n\nWhat: adds a.txt\n\nProof: tests pass\n- CI green\n\nRefs #123"]);
  structuredSha = (await git("git", ["rev-parse", "HEAD"], { cwd: dir })).stdout.trim();

  await writeFile(join(dir, "b.txt"), "two\n");
  await run(dir, ["add", "."]);
  await run(dir, ["commit", "-q", "-m", "fix: unstructured tweak"]);
  unstructuredSha = (await git("git", ["rev-parse", "HEAD"], { cwd: dir })).stdout.trim();
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("real commit fixtures", () => {
  it("reads a structured commit and extracts why/what/proof", async () => {
    const c = await readCommit(structuredSha, dir);
    expect(c.subject).toBe("feat: add structured fixture");
    expect(c.author).toBe("Fixture Bot");
    expect(c.files.some((f) => f.path === "a.txt")).toBe(true);
    expect(c.insertions).toBeGreaterThan(0);

    const card = buildCard(c);
    expect(card.why).toContain("prove structured extraction");
    expect(card.what).toContain("adds a.txt");
    expect(card.proof.some((p) => p.includes("tests pass"))).toBe(true);
    expect(card.proof.some((p) => p.includes("CI green"))).toBe(true);
    expect(card.proof.some((p) => p.includes("#123"))).toBe(true);
    expect(card.proof.some((p) => p.includes("+"))).toBe(true);

    const md = renderMarkdown(card);
    expect(md).toContain("Why");
    expect(md).toContain("What");
    expect(md).toContain("Proof");
  });

  it("reads an unstructured commit and falls back gracefully", async () => {
    const c = await readCommit(unstructuredSha, dir);
    expect(c.subject).toBe("fix: unstructured tweak");
    expect(c.files.some((f) => f.path === "b.txt")).toBe(true);

    const card = buildCard(c);
    expect(card.why).toContain("unstructured tweak");
    expect(card.what).toContain("b.txt");
    expect(card.proof.some((p) => p.includes("+"))).toBe(true);

    const md = renderMarkdown(card);
    expect(md).toContain("unstructured tweak");
  });
});
