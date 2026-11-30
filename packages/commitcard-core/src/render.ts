import type { CommitCard } from "./card.js";

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export function renderMarkdown(card: CommitCard): string {
  const c = card.commit;
  const lines = [
    `## ${c.subject}`,
    "",
    `**${c.shortSha}** · ${c.author} · ${c.date}`,
    "",
    "### Why",
    card.why,
    "",
    "### What",
    card.what,
    "",
    "### Proof",
    ...card.proof.map((p) => `- ${p}`),
    "",
  ];
  return lines.join("\n");
}

export function renderSvg(card: CommitCard): string {
  const c = card.commit;
  const W = 720;
  const pad = 28;
  const contentW = W - pad * 2;

  const whyLines = wrapText(card.why, 78);
  const whatLines = wrapText(card.what, 78);
  const proofLines: string[] = [];
  for (const p of card.proof) {
    const wrapped = wrapText("• " + p, 78);
    proofLines.push(...wrapped);
  }

  const headerH = 96;
  const sectionH = (title: string, lines: string[]) => 34 + lines.length * 20 + 14;
  const H = pad + headerH + sectionH("WHY", whyLines) + sectionH("WHAT", whatLines) + sectionH("PROOF", proofLines) + pad;

  let y = pad;
  const parts: string[] = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">`);
  parts.push(`<rect width="${W}" height="${H}" rx="16" fill="#0f172a"/>`);
  parts.push(`<rect x="0" y="0" width="${W}" height="6" rx="3" fill="#38bdf8"/>`);

  // header
  parts.push(`<text x="${pad}" y="${y + 30}" fill="#38bdf8" font-size="12" letter-spacing="2">COMMITCARD</text>`);
  const subjectLines = wrapText(c.subject, 62);
  let sy = y + 58;
  for (const l of subjectLines.slice(0, 2)) {
    parts.push(`<text x="${pad}" y="${sy}" fill="#f8fafc" font-size="20" font-weight="700">${escapeXml(l)}</text>`);
    sy += 24;
  }
  parts.push(`<text x="${pad}" y="${y + headerH - 8}" fill="#94a3b8" font-size="12">${escapeXml(c.shortSha)} · ${escapeXml(c.author)} · ${escapeXml(c.date)}</text>`);
  y += headerH;

  const section = (title: string, lines: string[], accent: string) => {
    parts.push(`<text x="${pad}" y="${y + 18}" fill="${accent}" font-size="11" font-weight="700" letter-spacing="2">${title}</text>`);
    let ly = y + 40;
    for (const l of lines) {
      parts.push(`<text x="${pad}" y="${ly}" fill="#e2e8f0" font-size="13">${escapeXml(l)}</text>`);
      ly += 20;
    }
    y += 34 + lines.length * 20 + 14;
  };

  section("WHY", whyLines, "#a78bfa");
  section("WHAT", whatLines, "#34d399");
  section("PROOF", proofLines, "#fbbf24");

  parts.push(`<text x="${pad}" y="${H - 10}" fill="#475569" font-size="10">+${c.insertions}/-${c.deletions} · ${c.files.length} file${c.files.length === 1 ? "" : "s"}</text>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

export async function renderPng(card: CommitCard, outPath: string): Promise<string> {
  const sharp = (await import("sharp")).default;
  const svg = renderSvg(card);
  await sharp(Buffer.from(svg)).png().toFile(outPath);
  return outPath;
}
