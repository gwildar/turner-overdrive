/**
 * The app's code as files, for the tests that check its shape (the
 * data-driven ratchet, the layers)
 */
import fs from "node:fs";
import path from "node:path";

/**
 * The .js files under a folder, as { file, text }
 * @param {string} dir
 * @param {string[]} [skip] - folders to leave out
 * @returns {{ file: string, text: string }[]}
 */
export function filesIn(dir, skip = []) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return skip.includes(p) ? [] : filesIn(p, skip);
    return p.endsWith(".js")
      ? [{ file: p, text: fs.readFileSync(p, "utf8") }]
      : [];
  });
}

/**
 * Every import (static or dynamic, not a JSDoc type's) in a folder's files, its target as a
 * path from the repo root ("src/core/rules/step-chips.js")
 * @param {string} dir
 * @returns {{ from: string, to: string }[]}
 */
export function importsOf(dir) {
  return filesIn(dir).flatMap(({ file, text }) =>
    [
      ...text.matchAll(/(?:from|import\()\s*"(\.{1,2}\/[^"]+)"(?!\)\.[A-Z])/g),
    ].map((m) => ({
      from: file,
      to: path.normalize(path.join(path.dirname(file), m[1])),
    })),
  );
}
