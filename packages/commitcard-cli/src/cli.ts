#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import http from "node:http";
import { readCommit, buildCard, lintCommit, renderMarkdown, renderSvg, renderPng } from "commitcard-core";

interface Args {
  sha: string;
  outDir: string;
  web: boolean;
  lint: boolean;
  help: boolean;
  noPng: boolean;
}

export function parseArgs(argv: string[]): Args {
  const args: Args = { sha: "HEAD", outDir: ".", web: false, lint: false, help: false, noPng: false };
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--web") args.web = true;
    else if (a === "--lint") args.lint = true;
    else if (a === "--no-png") args.noPng = true;
    else if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--out" || a === "-o") args.outDir = argv[++i] ?? ".";
    else if (a.startsWith("--out=")) args.outDir = a.slice("--out=".length);
    else if (a.startsWith("-")) throw new Error(`Unknown flag: ${a}`);
    else positional.push(a);
  }
  if (positional.length > 1) throw new Error("Too many positional arguments");
  if (positional.length === 1) args.sha = positional[0];
  return args;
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
  -h, --help   Show this help
`;

function htmlPage(markdown: string, svg: string, lintScore: number | null): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>CommitCard</title>
<style>
  body{margin:0;background:#0b1120;color:#e2e8f0;font-family:ui-monospace,Menlo,monospace;display:flex;flex-direction:column;align-items:center;padding:32px 16px}
  .card{max-width:760px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:16px;padding:24px}
  pre{white-space:pre-wrap;word-break:break-word;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;font-size:13px;line-height:1.6}
  .score{display:inline-block;padding:2px 10px;border-radius:999px;background:#1e293b;font-size:12px;margin-bottom:12px}
</style></head><body>
<div class="card">
${lintScore !== null ? `<div class="score">lint score: ${lintScore}/100</div>` : ""}
${svg}
<h2 style="font-size:13px;letter-spacing:2px;color:#94a3b8">MARKDOWN</h2>
<pre>${markdown.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}</pre>
</div></body></html>`;
}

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

  console.log(markdown);
  console.log(`---`);
  console.log(`Markdown: ${mdPath}`);
  console.log(`SVG:      ${svgPath}`);
  if (pngOut) console.log(`PNG:      ${pngOut}`);
  if (args.lint) {
    console.log(`---`);
    console.log(`Lint score: ${lint.score}/100`);
    for (const i of lint.issues) console.log(`  [${i.severity}] ${i.rule}: ${i.message}`);
    for (const s of lint.suggestions) console.log(`  -> ${s}`);
  }

  if (args.web) {
    const port = Number(process.env.PORT ?? 0);
    const html = htmlPage(markdown, svg, args.lint ? lint.score : null);
    const server = http.createServer((req, res) => {
      if (req.url === "/" || req.url === "/index.html") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(html);
      } else if (req.url === "/card.svg") {
        res.writeHead(200, { "content-type": "image/svg+xml" });
        res.end(svg);
      } else if (req.url === "/card.md") {
        res.writeHead(200, { "content-type": "text/markdown; charset=utf-8" });
        res.end(markdown);
      } else {
        res.writeHead(404); res.end("not found");
      }
    });
    await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const url = `http://127.0.0.1:${actualPort}/`;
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
