/**
 * The app's code as files, for the tests that check its shape (the
 * data-driven ratchet, the layers)
 */
import fs from "node:fs";
import path from "node:path";
import * as espree from "espree";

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
      ...text.matchAll(
        /(?:from|(?<!typeof )import\()\s*"(\.{1,2}\/[^"]+)"(?!\)\.[A-Z])/g,
      ),
    ].map((m) => ({
      from: file,
      to: path.normalize(path.join(path.dirname(file), m[1])),
    })),
  );
}

/**
 * A file's code as a syntax tree (espree, as eslint reads it)
 * @param {string} text
 * @returns {any}
 */
export function parse(text) {
  return espree.parse(text, {
    ecmaVersion: "latest",
    sourceType: "module",
    loc: true,
  });
}

/**
 * The app's own code: every .js file under src/ but its tests and data
 * @returns {{ file: string, text: string }[]}
 */
export const appCode = () => filesIn("src", ["src/test", "src/data"]);

/**
 * Every function in a syntax tree, with its name, first line and node
 * @param {any} node
 * @returns {{ name: string, line: number, node: any }[]}
 */
export function functionsIn(node, parent = null) {
  if (!node || typeof node.type !== "string") return [];
  const own = /Function/.test(node.type)
    ? [{ name: nameOf(node, parent), line: node.loc.start.line, node }]
    : [];
  return own.concat(
    Object.entries(node)
      .filter(([k]) => k !== "loc" && k !== "range")
      .flatMap(([, v]) =>
        (Array.isArray(v) ? v : [v]).flatMap((c) =>
          c && typeof c.type === "string" ? functionsIn(c, node) : [],
        ),
      ),
  );
}

/**
 * @param {any} node
 * @param {any} parent
 */
function nameOf(node, parent) {
  if (node.id?.name) return node.id.name;
  if (parent?.type === "VariableDeclarator") return parent.id.name;
  if (parent?.type === "Property" || parent?.type === "MethodDefinition")
    return parent.key?.name ?? String(parent.key?.value);
  return "(anonymous)";
}
