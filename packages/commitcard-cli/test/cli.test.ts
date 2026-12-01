import { describe, it, expect } from "vitest";
import { parseArgs } from "../src/cli.js";

describe("parseArgs", () => {
  it("defaults to HEAD", () => {
    const a = parseArgs([]);
    expect(a.sha).toBe("HEAD");
    expect(a.web).toBe(false);
    expect(a.lint).toBe(false);
  });
  it("parses sha and flags", () => {
    const a = parseArgs(["abc123", "--web", "--lint", "--out", "/tmp/x"]);
    expect(a.sha).toBe("abc123");
    expect(a.web).toBe(true);
    expect(a.lint).toBe(true);
    expect(a.outDir).toBe("/tmp/x");
  });
  it("parses --out=dir", () => {
    expect(parseArgs(["--out=/tmp/y"]).outDir).toBe("/tmp/y");
  });
  it("rejects unknown flags", () => {
    expect(() => parseArgs(["--bogus"])).toThrow();
  });
});

import { formatLintReport } from "../src/cli.js";

describe("formatLintReport", () => {
  it("renders score, issues and suggestions", () => {
    const out = formatLintReport({ score: 70, issues: [{ severity: "error", rule: "missing-why", message: "No 'Why:' section" }], suggestions: ["Add a Why line"] });
    expect(out).toContain("Lint score: 70/100");
    expect(out).toContain("[error] missing-why: No 'Why:' section");
    expect(out).toContain("-> Add a Why line");
  });
});

describe("parseArgs --port", () => {
  it("defaults to 4173", () => {
    expect(parseArgs([]).port).toBe(4173);
  });
  it("parses --port and --port=", () => {
    expect(parseArgs(["--port", "8080"]).port).toBe(8080);
    expect(parseArgs(["--port=9000"]).port).toBe(9000);
  });
  it("rejects invalid ports", () => {
    expect(() => parseArgs(["--port", "abc"])).toThrow(/Invalid port/);
    expect(() => parseArgs(["--port", "70000"])).toThrow(/Invalid port/);
  });
});
