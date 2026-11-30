import type { CommitInfo } from "./git.js";

export interface CommitCard {
  commit: CommitInfo;
  why: string;
  what: string;
  proof: string[];
}

const SECTION_RE = /^(why|what|proof)\s*:\s*(.*)$/gim;

function extractSections(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  const matches = [...body.matchAll(SECTION_RE)];
  for (let i = 0; i < matches.length; i++) {
    const key = matches[i][1].toLowerCase();
    const inline = matches[i][2]?.trim() ?? "";
    const start = matches[i].index! + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index! : body.length;
    const rest = body.slice(start, end).trim();
    const text = [inline, rest].filter(Boolean).join("\n").trim();
    out[key] = (out[key] ? out[key] + "\n" : "") + text;
  }
  return out;
}

function findIssueRefs(text: string): string[] {
  const refs = new Set<string>();
  for (const m of text.matchAll(/(?:#|\b(?:issue|pull|pr|merge)\s*#?)(\d+)\b/gi)) {
    if (m[1]) refs.add("#" + m[1]);
  }
  return [...refs];
}

function testHints(text: string): string[] {
  const hints: string[] = [];
  if (/\btest(s|ing)?\b/i.test(text)) hints.push("Tests mentioned in message");
  if (/\b(ci|continuous integration|github actions|workflow|pipeline)\b/i.test(text)) hints.push("CI/workflow mentioned in message");
  if (/\b(build|lint|typecheck|tsc)\b/i.test(text)) hints.push("Build/lint mentioned in message");
  return hints;
}

export function buildCard(commit: CommitInfo): CommitCard {
  const sections = extractSections(commit.body);
  const fullText = `${commit.subject}\n${commit.body}`;

  const why = sections.why?.trim() || fallbackWhy(commit);
  const what = sections.what?.trim() || fallbackWhat(commit);

  const proof: string[] = [];
  if (sections.proof?.trim()) {
    for (const line of sections.proof.split(/\n+/)) {
      const t = line.replace(/^[-*]\s*/, "").trim();
      if (t) proof.push(t);
    }
  }
  // always include diff stats as proof
  proof.push(`+${commit.insertions}/-${commit.deletions} across ${commit.files.length} file${commit.files.length === 1 ? "" : "s"}`);
  for (const h of testHints(fullText)) if (!proof.includes(h)) proof.push(h);
  const refs = findIssueRefs(fullText);
  if (refs.length) proof.push(`Linked: ${refs.join(", ")}`);

  return { commit, why, what, proof };
}

function fallbackWhy(commit: CommitInfo): string {
  const m = commit.subject.match(/^(?:feat|fix|chore|docs|refactor|test|perf|style|build|ci)(?:\([^)]+\))?!?:\s*(.*)$/i);
  const core = m ? m[1] : commit.subject;
  return `Change: ${core}. (No explicit "Why:" section in the commit message — add one to explain the motivation.)`;
}

function fallbackWhat(commit: CommitInfo): string {
  const files = commit.files.slice(0, 5).map((f) => f.path);
  const more = commit.files.length > 5 ? ` and ${commit.files.length - 5} more` : "";
  return `Modifies ${files.join(", ")}${more} (+${commit.insertions}/-${commit.deletions}).`;
}
