export interface CommitInfo {
  sha: string;
  shortSha: string;
  author: string;
  email: string;
  date: string;
  subject: string;
  body: string;
  files: string[];
  insertions: number;
  deletions: number;
}

export interface CommitCard {
  commit: CommitInfo;
  why: string;
  what: string;
  proof: string[];
}

export function placeholder(): string {
  return "commitcard-core";
}
