import { describe, it, expect, afterEach } from "vitest";
import { renderHtml, startCardServer } from "../src/server.js";
import type { Server } from "node:http";

let server: Server | null = null;
afterEach(async () => { if (server) await new Promise(r => server!.close(r)); server = null; });

describe("renderHtml", () => {
  it("includes svg, markdown and lint score", () => {
    const html = renderHtml("# hi <b>", "<svg></svg>", 42);
    expect(html).toContain("<svg></svg>");
    expect(html).toContain("# hi &lt;b&gt;");
    expect(html).toContain("42/100");
  });
  it("omits score when null", () => {
    expect(renderHtml("x", "<svg/>", null)).not.toContain("lint score");
  });
});

describe("startCardServer", () => {
  it("serves /, /card.svg, /card.md and 404", async () => {
    const { server: s, url } = await startCardServer({ markdown: "# md", svg: "<svg></svg>", lintScore: 10 });
    server = s;
    const base = url.endsWith("/") ? url.slice(0, -1) : url;
    const get = async (p: string) => { const r = await fetch(base + p); return { status: r.status, body: await r.text(), type: r.headers.get("content-type") }; };
    const root = await get("/");
    expect(root.status).toBe(200);
    expect(root.body).toContain("<svg></svg>");
    expect(root.body).toContain("# md");
    const svg = await get("/card.svg");
    expect(svg.status).toBe(200);
    expect(svg.type).toContain("image/svg");
    const md = await get("/card.md");
    expect(md.status).toBe(200);
    expect(md.body).toBe("# md");
    const nf = await get("/nope");
    expect(nf.status).toBe(404);
  });
});
