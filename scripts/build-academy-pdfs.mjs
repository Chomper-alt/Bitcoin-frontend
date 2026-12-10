// scripts/build-academy-pdfs.mjs
// Builds a downloadable PDF for each Trading Academy book. The books live in the backend
// (bitcoin-backend/academy/books) and their PDFs are served from bitcoin-backend/academy/pdfs
// to members only. This script renders them with the site's own Markdown renderer and prints
// with headless Edge or Chrome.
//
//   node scripts/build-academy-pdfs.mjs           every published book
//   node scripts/build-academy-pdfs.mjs 38 39 40  only these book numbers
//
// Expects the backend checked out next to this repo (set ACADEMY_BACKEND_DIR to override).
// Re-run after editing or adding any book. Headless Edge's launcher can return before the PDF is
// written, or not print at all, so the script waits for each file and retries with a fresh
// browser profile. Each book's old PDF is removed first so a stale file can't pass for a
// new one.
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(process.env.ACADEMY_BACKEND_DIR || join(root, "..", "bitcoin-backend"));
const catalogPath = join(backendDir, "academy", "catalog.js");
if (!existsSync(catalogPath)) throw new Error(`Backend academy catalogue not found at ${catalogPath}`);

const BROWSERS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const browser = process.env.PDF_BROWSER || BROWSERS.find((p) => existsSync(p));
if (!browser) throw new Error("No Edge or Chrome found. Set PDF_BROWSER to a Chromium-based browser.");

// The books and file names come from the backend catalogue.
const { BOOKS, pdfFileName, pdfPath } = await import(pathToFileURL(catalogPath).href);

// Bundle the site's Markdown renderer for Node.
const entry = `
  import React from "react";
  import { renderToStaticMarkup } from "react-dom/server";
  import Markdown from "./src/learn/Markdown.jsx";
  export const render = (source) => renderToStaticMarkup(React.createElement(Markdown, { source }));
`;

const bundled = await build({
  stdin: { contents: entry, resolveDir: root, loader: "jsx" },
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  write: false,
  logLevel: "silent",
  packages: "external", // React is loaded from node_modules at run time
});

const work = mkdtempSync(join(tmpdir(), "academy-pdf-"));
// Written inside the project so the bundle can import React from node_modules.
const cacheDir = join(root, "node_modules", ".cache");
mkdirSync(cacheDir, { recursive: true });
const modulePath = join(cacheDir, "academy-render.mjs");
writeFileSync(modulePath, bundled.outputFiles[0].text);
const { render } = await import(pathToFileURL(modulePath).href);

// Only published books have content; "Coming soon" entries get no PDF.
const only = process.argv.slice(2).map(Number).filter(Number.isInteger);
const books = BOOKS.filter((b) => b.published && (!only.length || only.includes(b.number))).map((b) => ({
  ...b,
  file: pdfFileName(b),
  out: pdfPath(b),
  introHtml: b.intro ? render(b.intro) : "",
  chapters: b.chapters.map((c) => ({ ...c, html: render(c.body) })),
}));

const logo = pathToFileURL(join(root, "public", "logos", "MetaX-light.png")).href;
const escape = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

const css = `
  @page { size: A4; margin: 20mm 18mm 22mm; @bottom-center { content: counter(page); font: 9pt Inter, "Segoe UI", sans-serif; color: #8a94a6; } }
  @page :first { @bottom-center { content: none; } }
  * { box-sizing: border-box; }
  body { margin: 0; font: 10.5pt/1.62 Inter, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; }
  .cover { height: 250mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
  .cover img { height: 16mm; width: auto; }
  .cover .eyebrow { font-size: 10pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #1769e0; }
  .cover h1 { margin: 6mm 0 4mm; font-size: 34pt; line-height: 1.1; letter-spacing: -.02em; }
  .cover .subtitle { font-size: 14pt; color: #475467; margin: 0; }
  .cover .level { display: inline-block; margin-top: 8mm; padding: 1.5mm 4mm; border-radius: 99px; background: #e8f0fd; color: #1769e0; font-size: 9pt; font-weight: 700; }
  .cover .foot { font-size: 8.5pt; color: #667085; border-top: 1px solid #e3e8ef; padding-top: 4mm; }
  .toc { page-break-after: always; }
  .toc h2, .chapter > h2 { font-size: 20pt; letter-spacing: -.01em; margin: 0 0 6mm; }
  .toc ol { padding-left: 6mm; } .toc li { margin: 2mm 0; font-size: 11pt; }
  .intro { margin-bottom: 8mm; color: #344054; }
  .chapter { page-break-before: always; }
  .chapter .num { font-size: 9pt; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #1769e0; }
  .md h3 { font-size: 13.5pt; margin: 7mm 0 2mm; page-break-after: avoid; }
  .md h4 { font-size: 11pt; margin: 5mm 0 1.5mm; page-break-after: avoid; }
  .md p { margin: 0 0 3mm; } .md ul, .md ol { margin: 0 0 3.5mm; padding-left: 6mm; } .md li { margin-bottom: 1.2mm; }
  .md code { background: #f2f4f7; padding: 0 1.2mm; border-radius: 1mm; font-size: 9.5pt; }
  .md hr { border: 0; border-top: 1px solid #e3e8ef; margin: 6mm 0; }
  .md-callout { margin: 4mm 0; padding: 3.5mm 4.5mm; border-left: 1.2mm solid #1769e0; background: #f1f6fe; border-radius: 1mm; page-break-inside: avoid; }
  .md-callout p:last-child, .md-callout ul:last-child { margin-bottom: 0; }
  .md-callout-label { display: block; margin-bottom: 1.2mm; font-size: 8pt; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #1769e0; }
  .md-callout.practice { border-left-color: #0e9f6e; background: #ecfdf5; } .md-callout.practice .md-callout-label { color: #0e9f6e; }
  .md-callout.warning { border-left-color: #d92d3a; background: #fef2f2; } .md-callout.warning .md-callout-label { color: #d92d3a; }
  .md-callout.example { border-left-color: #7c3aed; background: #f5f3ff; } .md-callout.example .md-callout-label { color: #7c3aed; }
  .md-table-wrap { margin: 3mm 0 4.5mm; page-break-inside: avoid; }
  .md-table { width: 100%; border-collapse: collapse; font-size: 9.5pt; line-height: 1.45; }
  .md-table th { text-align: left; font-size: 8pt; letter-spacing: .04em; text-transform: uppercase; color: #475467; background: #f2f4f7; padding: 2mm 3mm; border-bottom: 1px solid #d0d5dd; }
  .md-table td { padding: 2mm 3mm; border-top: 1px solid #e3e8ef; vertical-align: top; }
  .end { margin-top: 10mm; font-size: 9pt; color: #667085; border-top: 1px solid #e3e8ef; padding-top: 4mm; }
`;

const bookHtml = (b) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escape(b.title)}: MetaTraderX Trading Academy</title><style>${css}</style></head><body>
  <section class="cover">
    <div><img src="${logo}" alt="MetaTraderX"></div>
    <div>
      <div class="eyebrow">Trading Academy · Book ${b.number} of ${BOOKS.length}</div>
      <h1>${escape(b.title)}</h1>
      <p class="subtitle">${escape(b.subtitle)}</p>
      <span class="level">${escape(b.level)}</span>
    </div>
    <div class="foot">MetaTraderX Trading Academy. Educational material only, not financial advice. Trading involves risk, and you can lose money. Practise on the demo account before trading with real funds.</div>
  </section>
  <section class="toc">
    <h2>Contents</h2>
    ${b.introHtml ? `<div class="intro">${b.introHtml}</div>` : ""}
    <ol>${b.chapters.map((c) => `<li>${escape(c.title)}</li>`).join("")}</ol>
  </section>
  ${b.chapters.map((c) => `<section class="chapter"><div class="num">Chapter ${c.index + 1}</div><h2>${escape(c.title)}</h2>${c.html}</section>`).join("\n")}
  <p class="end">End of Book ${b.number}: ${escape(b.title)}. MetaTraderX Trading Academy.</p>
</body></html>`;

const profile = join(work, "profile");
const PRINT_ATTEMPTS = 6;

// Edge's launcher can exit before the PDF is written, so wait (up to 30 seconds) for the
// file to appear and stop growing before deciding the attempt failed.
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function waitForFile(path) {
  let lastSize = -1;
  for (let waited = 0; waited < 30000; waited += 500) {
    const size = existsSync(path) ? statSync(path).size : -1;
    if (size > 0 && size === lastSize) return;
    lastSize = size;
    pause(500);
  }
}
for (const b of books) {
  const htmlPath = join(work, `${b.file}.html`);
  const pdfOut = b.out;
  mkdirSync(dirname(pdfOut), { recursive: true });
  writeFileSync(htmlPath, bookHtml(b));
  rmSync(pdfOut, { force: true });
  for (let attempt = 1; attempt <= PRINT_ATTEMPTS && !existsSync(pdfOut); attempt++) {
    try {
      execFileSync(browser, [
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        "--allow-file-access-from-files",
        `--user-data-dir=${profile}-${b.number}-${attempt}`,
        `--print-to-pdf=${pdfOut}`,
        pathToFileURL(htmlPath).href,
      ], { stdio: "ignore", timeout: 120000 });
    } catch {
      /* retried by the loop */
    }
    waitForFile(pdfOut);
  }
  if (!existsSync(pdfOut)) throw new Error(`PDF was not created for book ${b.number} after ${PRINT_ATTEMPTS} attempts`);
  console.log(`Book ${String(b.number).padStart(2, "0")}: ${b.file} (${Math.round(statSync(pdfOut).size / 1024)} KB)`);
}
// Edge can keep its profile folder locked for a moment after printing; every PDF is
// already written, so a temp folder that won't delete is not worth failing the build.
try {
  rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
} catch {
  console.warn(`Could not remove the temporary folder ${work}`);
}
