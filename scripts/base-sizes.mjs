#!/usr/bin/env node
// base-sizes.mjs — write src/data/base-sizes.js from a rules snapshot
//
// Usage: npm run base-sizes [-- --input ~/tow-rules]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { format } from "prettier";
import { UNIT_STATS } from "../src/data/units.js";
import { baseSizeOf, unitKeysIn } from "./site-units.mjs";

const at = process.argv.indexOf("--input");
const input =
  at > 0 ? process.argv[at + 1] : path.join(os.homedir(), "tow-rules");
const dir = path.join(input, "raw/unit");
const keyOf = unitKeysIn(UNIT_STATS);

const sizes = {};
/** A page's unit, and those written up inside it (Orion's Hounds) */
function readSizes(node) {
  if (!node || typeof node !== "object") return;
  const { slug, baseSize } = node.fields ?? {};
  const key = slug && baseSize && keyOf(slug);
  const size = baseSizeOf(baseSize);
  if (key && size) sizes[key] = size;
  Object.values(node).forEach(readSizes);
}
for (const file of fs.readdirSync(dir))
  readSizes(JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")));
const lines = Object.keys(sizes)
  .sort()
  .map((k) => `  ${JSON.stringify(k)}: [${sizes[k].join(", ")}],`);
const text = `/**
 * Each unit's base, [front, depth] in mm, by its key: the smallest where
 * several are allowed. Written by \`npm run base-sizes\` from the rules
 * snapshot: don't edit it by hand
 * @type {Record<string, [number, number]>}
 */
export const BASE_SIZES = {
${lines.join("\n")}
};
`;
const file = new URL("../src/data/base-sizes.js", import.meta.url);
fs.writeFileSync(file, await format(text, { parser: "babel" }));
console.log(`${lines.length} base sizes`);
