#!/usr/bin/env node
// Asserts that app/globals.css matches its token contracts:
// - every color of the `design-tokens-site` block in this repository's DESIGN.md, in light, dark and
//   the no-JS dark fallback, and that text keeps 4.5:1 on every surface it sits on;
// - the radii, spacing and motion of Island's Graphite contract (`design-tokens`).
//
// Island's DESIGN.md is read from a sibling checkout (../island/DESIGN.md, or ISLAND_LOCAL_CHECKOUT)
// when present, otherwise fetched from the browser repo's `designBranch` (site.config.ts),
// with ISLAND_READ_TOKEN (or GITHUB_TOKEN) when set. Without access only that part is skipped.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { designRawUrl, siteConfig } from "../site.config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localDesign = path.resolve(
  root,
  process.env.ISLAND_LOCAL_CHECKOUT || "../island",
  "DESIGN.md",
);
const cssPath = path.join(root, "app/globals.css");

async function loadDesign() {
  if (existsSync(localDesign)) {
    return { text: readFileSync(localDesign, "utf8"), source: localDesign };
  }
  const url = designRawUrl("DESIGN.md");
  if (siteConfig.designBranch !== siteConfig.branch) {
    console.warn(
      `check:tokens: reading DESIGN.md from ${siteConfig.designBranch}, not ${siteConfig.branch} ` +
        "(see designBranch in site.config.ts)",
    );
  }
  const token = process.env.ISLAND_READ_TOKEN || process.env.GITHUB_TOKEN || "";
  const headers = { "User-Agent": "island-site-check-tokens" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) {
    throw new Error(
      `could not read DESIGN.md: no local checkout at ${localDesign} and ${url} returned HTTP ${res.status}`,
    );
  }
  return { text: await res.text(), source: url };
}

function extractTokens(markdown, block) {
  const match = markdown.match(new RegExp("```" + block + "\\s*\\n([\\s\\S]*?)\\n```"));
  if (!match) throw new Error(`DESIGN.md has no \`\`\`${block} fenced block`);
  return JSON.parse(match[1]);
}

// Returns the declarations of the first rule whose selector matches exactly (top level or
// nested one level inside an at-rule).
function declarationsFor(css, selector) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|[}{;\\s])${escaped}\\s*\\{([^{}]*)\\}`, "m");
  const m = stripped.match(re);
  if (!m) return null;
  const decls = new Map();
  for (const part of m[2].split(";")) {
    const i = part.indexOf(":");
    if (i === -1) continue;
    const name = part.slice(0, i).trim();
    if (name.startsWith("--")) decls.set(name, part.slice(i + 1).trim());
  }
  return decls;
}

function mediaBlock(css, query) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const start = stripped.indexOf(`@media ${query}`);
  if (start === -1) return null;
  let depth = 0;
  for (let i = stripped.indexOf("{", start); i < stripped.length; i++) {
    if (stripped[i] === "{") depth++;
    if (stripped[i] === "}" && --depth === 0) {
      return stripped.slice(stripped.indexOf("{", start) + 1, i);
    }
  }
  return null;
}

const norm = (v) => String(v).replace(/\s+/g, " ").replace(/\s*,\s*/g, ", ").trim().toUpperCase();

const cssName = (key) => `--${key.replace(/_/g, "-")}`;

// [text, surfaces it sits on]; every pair needs WCAG AA for body text.
const CONTRAST = [
  ["text", ["surface", "surface_2", "background", "fill", "segment_selected"]],
  ["text_2", ["surface", "surface_2", "background", "fill"]],
  ["text_3", ["surface"]],
  ["accent", ["surface"]],
  ["surface", ["accent"]],
  ["accent_text", ["accent_soft"]],
  ["warning_text", ["warning_bg"]],
  ["success", ["surface"]],
  ["danger", ["surface"]],
  ["branch_a", ["surface"]],
  ["branch_b", ["surface"]],
  ["branch_c", ["surface"]],
  ["branch_d", ["surface"]],
];

function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

async function main() {
  const site = extractTokens(readFileSync(path.join(root, "DESIGN.md"), "utf8"), "design-tokens-site");
  let tokens = null;
  try {
    tokens = extractTokens((await loadDesign()).text, "design-tokens");
  } catch (err) {
    console.warn(`check:tokens: radii, spacing and motion not checked: ${err.message}`);
  }
  const css = readFileSync(cssPath, "utf8");

  const light = declarationsFor(css, ":root");
  const dark = declarationsFor(css, ":root.dark");
  const mediaCss = mediaBlock(css, "(prefers-color-scheme: dark)");
  const darkMedia = mediaCss && declarationsFor(mediaCss, ":root:not(.light):not(.dark)");

  const rows = [];
  const expect = (block, blockName, variable, expected) => {
    const actual = block ? block.get(variable) : undefined;
    rows.push({
      where: `${blockName} ${variable}`,
      expected: String(expected),
      actual: actual ?? "(missing)",
      ok: actual !== undefined && norm(actual) === norm(expected),
    });
  };

  if (!light) throw new Error("app/globals.css has no `:root { ... }` block");
  const keys = new Set([...Object.keys(site.colors.light), ...Object.keys(site.colors.dark)]);
  for (const key of keys) {
    expect(light, ":root", cssName(key), site.colors.light[key] ?? "(not in DESIGN.md)");
    expect(dark, ":root.dark", cssName(key), site.colors.dark[key] ?? "(not in DESIGN.md)");
    expect(darkMedia, "@media dark :root", cssName(key), site.colors.dark[key] ?? "(not in DESIGN.md)");
  }
  if (tokens) {
    expect(light, ":root", "--radius-sm", `${tokens.radii.radius_small}px`);
    expect(light, ":root", "--radius-md", `${tokens.radii.radius_medium}px`);
    for (const [key, value] of Object.entries(tokens.spacing ?? {})) {
      expect(light, ":root", `--${key.replace(/_/g, "-")}`, `${value}px`);
    }
    if (tokens.motion) {
      expect(light, ":root", "--motion-fast", `${tokens.motion.fast_ms}ms`);
      expect(light, ":root", "--motion-enter", `${tokens.motion.enter_ms}ms`);
      expect(light, ":root", "--motion-reveal", `${tokens.motion.reveal_ms}ms`);
      expect(light, ":root", "--ease-out", tokens.motion.ease_out);
    }
  }

  const faint = [];
  for (const [theme, colors] of Object.entries(site.colors)) {
    for (const [fg, surfaces] of CONTRAST) {
      for (const bg of surfaces) {
        const ratio = contrast(colors[fg], colors[bg]);
        if (ratio < 4.5) faint.push(`${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
      }
    }
  }
  if (faint.length) {
    console.error(`Text below 4.5:1:\n  ${faint.join("\n  ")}`);
    process.exit(1);
  }

  const failed = rows.filter((r) => !r.ok);
  console.log(`check:tokens — ${site.contract} v${site.version} colors`);
  if (failed.length) {
    const w = Math.max(...failed.map((r) => r.where.length));
    console.error(`\n${failed.length} of ${rows.length} tokens drifted from DESIGN.md:\n`);
    for (const r of failed) {
      console.error(`  ${r.where.padEnd(w)}  - expected ${r.expected}`);
      console.error(`  ${" ".repeat(w)}  + found    ${r.actual}`);
    }
    console.error("\nUpdate app/globals.css (or DESIGN.md) so both agree.");
    process.exit(1);
  }
  console.log(`All ${rows.length} tokens match app/globals.css.`);
}

main().catch((err) => {
  console.error(`check:tokens failed: ${err.message}`);
  process.exit(1);
});
