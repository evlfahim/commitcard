import http from "node:http";
import type { AddressInfo } from "node:net";

export interface CardServerOptions {
  markdown: string;
  svg: string;
  lintScore?: number | null;
  title?: string;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function renderHtml(markdown: string, svg: string, lintScore: number | null = null, title = "CommitCard"): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  body{margin:0;background:#0b1120;color:#e2e8f0;font-family:ui-monospace,Menlo,monospace;display:flex;flex-direction:column;align-items:center;padding:32px 16px}
  .card{max-width:760px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:16px;padding:24px}
  pre{white-space:pre-wrap;word-break:break-word;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:16px;font-size:13px;line-height:1.6}
  .score{display:inline-block;padding:2px 10px;border-radius:999px;background:#1e293b;font-size:12px;margin-bottom:12px}
  h2{font-size:13px;letter-spacing:2px;color:#94a3b8}
</style></head><body>
<div class="card">
${lintScore !== null ? `<div class="score">lint score: ${lintScore}/100</div>` : ""}
${svg}
<h2>MARKDOWN</h2>
<pre>${escapeHtml(markdown)}</pre>
</div></body></html>`;
}

export function createCardServer(opts: CardServerOptions): http.Server {
  const html = renderHtml(opts.markdown, opts.svg, opts.lintScore ?? null, opts.title);
  return http.createServer((req, res) => {
    const url = (req.url ?? "/").split("?")[0];
    if (url === "/" || url === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
    } else if (url === "/card.svg") {
      res.writeHead(200, { "content-type": "image/svg+xml" });
      res.end(opts.svg);
    } else if (url === "/card.md") {
      res.writeHead(200, { "content-type": "text/markdown; charset=utf-8" });
      res.end(opts.markdown);
    } else {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
    }
  });
}

export async function startCardServer(opts: CardServerOptions, port = 0, host = "127.0.0.1"): Promise<{ server: http.Server; url: string }> {
  const server = createCardServer(opts);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => resolve());
  });
  const addr = server.address() as AddressInfo;
  return { server, url: `http://${host}:${addr.port}/` };
}
