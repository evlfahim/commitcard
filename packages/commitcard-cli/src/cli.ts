#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { readCommit, buildCard, lintCommit, renderMarkdown, renderSvg, renderPng, startCardServer, CommitError } from "commitcard-core";

interface Args {
  sha: string;
  outDir: string;
  web: boolean;
  lint: boolean;
  help: boolean;
  noPng: boolean;
  port: number;
}

export function parseArgs(argv: string[]): Args {
  const args: Args = { sha: "HEAD", outDir: ".", web: false, lint: false, help: false, noPng: false, port: 4173 };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--web") args.web = true;
    else if (a === "--lint") args.lint = true;
    else if (a === "--no-png") args.noPng = true;
    else if (a === "--port") args.port = Number(argv[++i]);
    else if (a.startsWith("--port=")) args.port = Number(a.slice("--port=".length));
    else if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--out" || a === "-o") args.outDir = argv[++i] ?? ".";
    else if (a.startsWith("--out=")) args.outDir = a.slice("--out=".length);
    else if (a.startsWith("-")) throw new Error(`Unknown flag: ${a}`);
    else positional.push(a);
  }
  if (positional.length > 1) throw new Error("Too many positional arguments");
  if (!Number.isInteger(args.port) || args.port < 0 || args.port > 65535) throw new Error(`Invalid port: ${args.port}`);
  if (positional.length === 1) args.sha = positional[0];
  return args;
}

export function formatLintReport(lint: { score: number; issues: { severity: string; rule: string; message: string }[]; suggestions: string[] }): string {
  const lines = [`Lint score: ${lint.score}/100`];
  for (const i of lint.issues) lines.push(`  [${i.severity}] ${i.rule}: ${i.message}`);
  for (const s of lint.suggestions) lines.push(`  -> ${s}`);
  return lines.join("\n");
}

const HELP = `commitcard - turn a git commit into a shareable card

Usage:
  commitcard [<sha>] [--out <dir>] [--web] [--lint] [--no-png]

Options:
  <sha>        Commit to render (default: HEAD)
  -o, --out    Output directory (default: current directory)
  --web        Start a local web preview server after generating
  --lint       Print commit-message lint report
  --no-png     Skip PNG rendering (SVG + Markdown only)
  --port <n>   Port for --web preview (default: 4173; env PORT overrides)
  -h, --help   Show this help
`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(HELP); return; }

  const commit = await readCommit(args.sha);
  const card = buildCard(commit);
  const markdown = renderMarkdown(card);
  const svg = renderSvg(card);

  await mkdir(args.outDir, { recursive: true });
  const base = path.join(args.outDir, `commitcard-${commit.shortSha}`);
  const mdPath = base + ".md";
  const svgPath = base + ".svg";
  const pngPath = base + ".png";
  await writeFile(mdPath, markdown);
  await writeFile(svgPath, svg);
  let pngOut: string | null = null;
  if (!args.noPng) {
    try { pngOut = await renderPng(card, pngPath); }
    catch (err) { console.error(`PNG render skipped: ${(err as Error).message}`); }
  }

  const lint = lintCommit(commit);

  if (args.lint) {
    console.log(formatLintReport(lint));
    console.error(`Files written: ${mdPath}, ${svgPath}${pngOut ? `, ${pngOut}` : ""}`);
  } else {
    console.log(markdown);
    console.log(`---`);
    console.log(`Markdown: ${mdPath}`);
    console.log(`SVG:      ${svgPath}`);
    if (pngOut) console.log(`PNG:      ${pngOut}`);
  }

  if (args.web) {
    const port = process.env.PORT ? Number(process.env.PORT) : args.port;
    let url: string;
    try {
      ({ url } = await startCardServer(
        { markdown, svg, lintScore: args.lint ? lint.score : null, title: `CommitCard ${commit.shortSha}` },
        port,
        "127.0.0.1"
      ));
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "EADDRINUSE") {
        console.error(`commitcard: port ${port} is already in use (try --port <n>)`);
        process.exit(1);
      }
      throw err;
    }
    console.log(`---`);
    console.log(`Web preview: ${url}`);
    console.log("Press Ctrl+C to stop.");
    await new Promise(() => {}); // keep alive
  }
}

import { realpathSync } from "node:fs";
const isMain = (() => {
  try {
    const entry = process.argv[1];
    if (!entry) return false;
    return import.meta.url === new URL(`file://${realpathSync(entry)}`).href;
  } catch { return false; }
})();
if (isMain) {
main().catch((err) => {
  console.error(`commitcard: ${err.message ?? err}`);
  process.exit(1);
});
}
