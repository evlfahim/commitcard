import type { CommitInfo } from "./git.js";

export interface LintIssue {
  rule: string;
  severity: "error" | "warning" | "info";
  message: string;
  suggestion: string;
}

export interface LintResult {
  score: number; // 0-100
  issues: LintIssue[];
  suggestions: string[];
}

const SECTION_RE = /^(why|what|proof)\s*:/gim;

export function lintCommit(commit: CommitInfo): LintResult {
  const issues: LintIssue[] = [];
  const fullText = `${commit.subject}\n${commit.body}`;

  // subject length
  if (commit.subject.length > 72) {
    issues.push({ rule: "subject-too-long", severity: "warning", message: `Subject is ${commit.subject.length} chars (>72)`, suggestion: "Shorten the subject to <=72 characters." });
  }
  if (commit.subject.length === 0) {
    issues.push({ rule: "missing-subject", severity: "error", message: "Subject is empty", suggestion: "Add a one-line subject describing the change." });
  }

  // conventional prefix
  if (!/^(feat|fix|chore|docs|refactor|test|perf|style|build|ci|revert)(\([^)]+\))?!?:/i.test(commit.subject)) {
    issues.push({ rule: "missing-type-prefix", severity: "info", message: "Subject lacks a conventional type prefix (feat:, fix:, ...)", suggestion: "Prefix the subject with a type, e.g. 'feat: add card linter'." });
  }

  // structured sections
  const sections = new Set([...commit.body.matchAll(SECTION_RE)].map((m) => m[1].toLowerCase()));
  if (!sections.has("why")) {
    issues.push({ rule: "missing-why", severity: "error", message: "No 'Why:' section", suggestion: "Add a 'Why:' line explaining the motivation (e.g. 'Why: users can't tell why a commit changed')." });
  }
  if (!sections.has("what")) {
    issues.push({ rule: "missing-what", severity: "warning", message: "No 'What:' section", suggestion: "Add a 'What:' line describing the change." });
  }
  if (!sections.has("proof")) {
    issues.push({ rule: "missing-proof", severity: "warning", message: "No 'Proof:' section", suggestion: "Add a 'Proof:' line with test/CI results or diff stats." });
  }

  // issue/PR reference
  if (!/(?:#|\b(?:issue|pull|pr|merge)\s*#?)\d+/i.test(fullText)) {
    issues.push({ rule: "missing-issue-ref", severity: "info", message: "No linked issue/PR reference", suggestion: "Add 'Refs #123' or 'Closes #123' to link the change to an issue." });
  }

  // body length
  if (commit.body.trim().length < 20) {
    issues.push({ rule: "thin-body", severity: "warning", message: "Body is very short", suggestion: "Add a body with Why/What/Proof sections." });
  }

  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.filter((i) => i.severity === "warning").length;
  const infos = issues.filter((i) => i.severity === "info").length;
  const score = Math.max(0, 100 - errors * 25 - warnings * 10 - infos * 5);

  const suggestions = issues.map((i) => i.suggestion);
  if (suggestions.length === 0) suggestions.push("Commit message is well structured. Nice work.");

  return { score, issues, suggestions };
}
