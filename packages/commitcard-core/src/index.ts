export { readCommit, parseCommit } from "./git.js";
export type { CommitInfo, FileChange } from "./git.js";

export interface CommitCard {
  commit: import("./git.js").CommitInfo;
  why: string;
  what: string;
  proof: string[];
}
