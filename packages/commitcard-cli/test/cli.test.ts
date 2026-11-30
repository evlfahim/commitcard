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
