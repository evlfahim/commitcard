import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface FileChange {
  path: string;
  insertions: number;
  deletions: number;
  binary: boolean;
}

export interface CommitInfo {
  sha: string;
  shortSha: string;
  author: string;
  email: string;
  date: string; // ISO 8601
  subject: string;
  body: string;
  files: FileChange[];
  insertions: number;
  deletions: number;
}

const FORMAT = "%H%n%an%n%ae%n%at%n%B%n===COMMITCARD_END===";

async function git(args: string[], cwd: string): Promise<string> {
  const { stdout } = await execFileAsync("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}

export class CommitError extends Error {}

export async function readCommit(sha: string, cwd: string = process.cwd()): Promise<CommitInfo> {
  let raw: string;
  try {
    raw = await git(["show", "--no-color", "--format=" + FORMAT, "--numstat", "--find-renames", sha], cwd);
  } catch (err) {
    const e = err as { message?: string; stderr?: string };
    const stderr = String(e?.stderr ?? "");
    const msg = String(e?.message ?? err);
    const detail = (stderr.trim() || msg).split("\n").filter(Boolean).pop() ?? msg;
    if (/not a git repository|inside a git repository/i.test(stderr + msg)) {
      throw new CommitError("not a git repository (run commitcard inside a git repo)");
    }
    if (/bad revision|unknown revision|ambiguous argument|did not match|not found|no such|fatal/i.test(stderr + msg)) {
      throw new CommitError(`commit not found: ${sha}`);
    }
    throw new CommitError(`git error reading commit ${sha}: ${detail}`);
  }
  return parseCommit(raw, sha);
}

export function parseCommit(raw: string, sha: string): CommitInfo {
  const endMarker = "===COMMITCARD_END===";
  const idx = raw.indexOf(endMarker);
  const head = idx >= 0 ? raw.slice(0, idx) : raw;
  const tail = idx >= 0 ? raw.slice(idx + endMarker.length) : "";

  const lines = head.split("\n");
  const fullSha = lines[0]?.trim() ?? sha;
  const author = lines[1] ?? "";
  const email = lines[2] ?? "";
  const epoch = Number(lines[3]);
  const message = lines.slice(4).join("\n").replace(/\n+$/, "");

  const subject = message.split("\n")[0]?.trim() ?? "";
  const body = message.slice(subject.length).replace(/^\n/, "").trim();

  const files: FileChange[] = [];
  for (const line of tail.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // numstat line: "<add>\t<del>\t<path>" or "-\t-\t<path>" for binary; rename: "<add>\t<del>\t<old> => <new>" or "<add>\t<del>\t<new> (rename from <old>)"
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const [addRaw, delRaw, ...rest] = parts;
    const path = rest.join("\t").trim();
    const binary = addRaw === "-" || delRaw === "-";
    files.push({
      path,
      insertions: binary ? 0 : Number(addRaw) || 0,
      deletions: binary ? 0 : Number(delRaw) || 0,
      binary,
    });
  }

  const insertions = files.reduce((s, f) => s + f.insertions, 0);
  const deletions = files.reduce((s, f) => s + f.deletions, 0);

  return {
    sha: fullSha,
    shortSha: fullSha.slice(0, 7),
    author,
    email,
    date: Number.isFinite(epoch) && epoch > 0 ? new Date(epoch * 1000).toISOString() : "",
    subject,
    body,
    files,
    insertions,
    deletions,
  };
}
