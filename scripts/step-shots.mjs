/**
 * Phone-width pictures of every step the step snapshots hold, for the
 * before/after pages of a PR that changes how panels look.
 *
 *   npm run build && npx vitest run src/test/step-snapshots.test.js
 *   node scripts/step-shots.mjs --out <dir> [--only <army>]
 *
 * Reads .superpowers/step-snapshots/*.txt (written by the snapshot test)
 * and the built CSS in dist/assets/; writes <army> - <turn>/<phase>-<step>.png.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (/** @type {string} */ name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const out = opt("--out");
const only = opt("--only");
if (!out) {
  console.error(
    "usage: node scripts/step-shots.mjs --out <dir> [--only <army>]",
  );
  process.exit(1);
}

const SNAPSHOTS = path.resolve(".superpowers/step-snapshots");
const cssFile = fs.readdirSync("dist/assets").find((f) => f.endsWith(".css"));
if (!cssFile) throw new Error("no built CSS: run npm run build first");
const css = fs.readFileSync(path.join("dist/assets", cssFile), "utf8");

/**
 * The steps in one snapshot file: "## phase / step" then its HTML lines
 * @param {string} text
 */
function steps(text) {
  /** @type {{ name: string, html: string }[]} */
  const found = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("## "))
      found.push({ name: line.slice(3).trim(), html: "" });
    else if (found.length && line.startsWith("<"))
      found[found.length - 1].html += line;
  }
  return found;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 800 } });
let count = 0;
for (const file of fs
  .readdirSync(SNAPSHOTS)
  .filter((f) => f.endsWith(".txt"))) {
  if (only && !file.startsWith(only)) continue;
  const dir = path.join(out, file.replace(/\.txt$/, ""));
  fs.mkdirSync(dir, { recursive: true });
  for (const { name, html } of steps(
    fs.readFileSync(path.join(SNAPSHOTS, file), "utf8"),
  )) {
    await page.setContent(
      `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="bg-wh-bg text-wh-text">${html}</body></html>`,
    );
    const png = path.join(dir, `${name.replace(/\s*\/\s*/, "-")}.png`);
    await page.screenshot({ path: png, fullPage: true });
    count++;
  }
}
await browser.close();
console.log(`${count} pictures in ${out}`);
