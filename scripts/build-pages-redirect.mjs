#!/usr/bin/env node
// Writes the pages that replace the old GitHub Pages site (https://island-browser.github.io/site/).
// GitHub Pages cannot answer with a 301, so every old page becomes a small HTML file with an
// immediate refresh and a canonical link to the same path on the current site. 404.html does the
// same for any other path.
//
// Usage: node scripts/build-pages-redirect.mjs <output directory>

import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { siteConfig } from "../site.config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const origin = siteConfig.defaultSiteUrl.replace(/\/+$/, "");
/** Path prefix GitHub Pages serves this repository under. */
const oldPrefix = `/${siteConfig.siteRepo}`;

const page = (target, script, refresh) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Island has moved</title>
<link rel="canonical" href="${target}">
<script>${script}</script>
${refresh ? `<meta http-equiv="refresh" content="0; url=${target}">\n` : ""}</head>
<body>
<p>The Island site has moved to <a href="${target}">${target}</a>.</p>
</body>
</html>
`;

/** The page for one old path; the script keeps the query and the #section, which refresh drops. */
export const redirectPage = (pathname) => {
  const target = `${origin}${pathname}`;
  return page(target, `location.replace(${JSON.stringify(target)}+location.search+location.hash)`, true);
};

/** GitHub Pages serves this for every path without a file. */
export const notFoundPage = () =>
  page(
    `${origin}/`,
    `location.replace(${JSON.stringify(origin)}+location.pathname.replace(/^${oldPrefix.replaceAll("/", "\\/")}(?=\\/|$)/,"")+location.search+location.hash)`,
    false,
  );

/** Paths the old site served: the fixed pages and the user guide. */
export function oldPaths() {
  const guide = readdirSync(path.join(root, "data/user-guide"), { recursive: true })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => file.endsWith(".md") && file !== "SUMMARY.md" && file !== "README.md")
    .map((file) => `/docs/${file.replace(/\.md$/, "").replace(/\/README$/, "")}/`);
  return ["/", "/changelog/", "/docs/", "/docs/technical/", "/download/", "/privacy/", ...guide.sort()];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) {
    console.error("usage: build-pages-redirect.mjs <output directory>");
    process.exit(1);
  }
  const paths = oldPaths();
  for (const pathname of paths) {
    const dir = path.join(out, pathname);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "index.html"), redirectPage(pathname));
  }
  writeFileSync(path.join(out, "404.html"), notFoundPage());
  console.log(`[pages-redirect] ${paths.length} pages and 404.html -> ${origin}`);
}
