#!/usr/bin/env node
// compare-rules-text.mjs — what the rules site's text says that ours doesn't
//
// Usage:
//   npm run compare:text [-- --input ~/tow-rules]
//
// Reads the snapshot's magic items and special rules (npm run crawl:rules)
// and writes {input}/missing-text.md: each one whose official text has a
// number or a limiting phrase that the app's text and data don't, and each
// that changes a characteristic, or lasts for the game, where the app has
// only words. Leads to check by eye. The report quotes the official text: never commit it.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { CORE_MAGIC_ITEMS } from "../src/data/magic-items.js";
import { SPECIAL_RULES } from "../src/data/special-rules.js";
import { missingFacts, onlySaid } from "./rules-text/missing-facts.mjs";

const at = process.argv.indexOf("--input");
const INPUT = path.resolve(
  (at !== -1 && process.argv[at + 1]) || path.join(os.homedir(), "tow-rules"),
);

/** A rich-text node's own text, without that of the entries it links to */
const text = (n) =>
  !n
    ? ""
    : n.nodeType === "text"
      ? n.value
      : (n.content || []).map(text).join("") +
        (["paragraph", "list-item"].includes(n.nodeType) ? " " : "");

const key = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/\s*\([^)]*\)|\*+/g, "")
    .replace(/^the /, "")
    .trim();

/** Everything an entry says or does, in words: its text and its data */
const said = (entry) => {
  const rest = { ...entry, points: undefined };
  const plain = JSON.stringify(rest);
  const own = [
    rest.armourBase ? `${rest.armourBase}+` : "",
    rest.singleUse ? "single use" : "",
  ];
  return [plain, ...own].join(" ");
};

/**
 * The official entries of a type in these snapshot folders, by name: each a
 * page of its own, or held in a list's page (an army's magic items)
 * @param {string[]} dirs
 * @param {string} type - the site's content type
 * @returns {Map<string, any>} name → its fields
 */
function officialEntries(dirs, type) {
  const found = new Map();
  (function walk(/** @type {any} */ n) {
    if (!n || typeof n !== "object") return;
    const held = Array.isArray(n.data?.[type]) ? n.data[type] : [];
    for (const { fields } of [
      ...(n.sys?.contentType?.sys?.id === type ? [n] : []),
      ...held,
    ])
      if (fields?.name && fields.body) found.set(fields.name.trim(), fields);
    for (const v of Object.values(n)) walk(v);
  })(
    dirs
      .map((d) => path.join(INPUT, "raw", d))
      .filter((d) => fs.existsSync(d))
      .flatMap((d) => fs.readdirSync(d).map((f) => path.join(d, f)))
      .map((f) => JSON.parse(fs.readFileSync(f, "utf8"))),
  );
  return found;
}

/**
 * @param {Map<string, any>} site - the official entries
 * @param {any[]} entries - the app's
 * @param {(e: any) => string} nameOf
 */
function compare(site, entries, nameOf) {
  // an item or rule may be in the data more than once (an army's own)
  const byName = new Map();
  for (const e of entries)
    byName.set(key(nameOf(e)), [...(byName.get(key(nameOf(e))) ?? []), e]);
  const found = [];
  const unknown = [];
  let checked = 0;
  for (const fields of site.values()) {
    const official = text(fields.body).replace(/\s+/g, " ").trim();
    const ours = byName.get(key(fields.name));
    if (!ours) {
      unknown.push(fields.name);
      continue;
    }
    checked += 1;
    const facts = missingFacts(official, ours.map(said).join(" "));
    const missing = [
      ...facts.numbers,
      ...facts.phrases,
      ...new Set(ours.flatMap((e) => onlySaid(official, e))),
    ];
    if (missing.length)
      found.push({ name: fields.name, official, ours, missing });
  }
  return {
    found: found.sort((a, b) => b.missing.length - a.missing.length),
    checked,
    unknown,
  };
}

const section = (title, { found, checked, unknown }) =>
  [
    `## ${title}: ${found.length} of ${checked} to check`,
    ...found.map(({ name, official, ours, missing }) =>
      [
        `### ${name}`,
        `Missing: ${missing.join(", ")}`,
        `- Official: ${official}`,
        ...ours.map((e) => `- Ours: ${e.effect ?? e.description ?? ""}`),
      ].join("\n\n"),
    ),
    `Not in the app: ${unknown.join(", ") || "none"}`,
  ].join("\n\n");

const items = compare(
  officialEntries(
    ["magic-items", "warhammer-armies", "magic-item"],
    "magicItem",
  ),
  CORE_MAGIC_ITEMS,
  (i) => i.name,
);
const rules = compare(
  officialEntries(["special-rules"], "rule"),
  SPECIAL_RULES,
  (r) => r.displayName,
);
const out = path.join(INPUT, "missing-text.md");
fs.writeFileSync(
  out,
  [
    "# Official text ours may lack",
    section("Magic items", items),
    section("Special rules", rules),
  ].join("\n\n"),
);
for (const [title, r] of Object.entries({ items, rules }))
  console.log(
    `${title}: ${r.checked} compared, ${r.found.length} to check, ${r.unknown.length} not in the app`,
  );
console.log(out);
