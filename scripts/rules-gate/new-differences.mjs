#!/usr/bin/env node
// new-differences.mjs — fail when a PR adds differences between the app's
// data and the rules snapshot. Differences already on main don't count.
//
// Usage: node scripts/rules-gate/new-differences.mjs <base.json> <head.json> [--list <file>]
//
// Prints only a count (job logs are public); --list writes the keys to a file.

import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { flattenDifferences } from "./flatten.mjs";

/**
 * @param {any} base comparison.json for main
 * @param {any} head comparison.json for the PR
 * @returns {string[]} keys in head that are not in base
 */
export function newDifferences(base, head) {
  const before = new Set(flattenDifferences(base));
  return flattenDifferences(head).filter((k) => !before.has(k));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [basePath, headPath] = process.argv.slice(2);
  const i = process.argv.indexOf("--list");
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  const added = newDifferences(read(basePath), read(headPath));
  if (i !== -1) fs.writeFileSync(process.argv[i + 1], added.join("\n") + "\n");
  console.log(`Rules: ${added.length} new difference(s)`);
  process.exit(added.length ? 1 : 0);
}
