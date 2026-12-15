/**
 * The ratchet: code outside src/data/ doesn't name rules or read behaviour
 * from rules text. A behaviour belongs on the rule's or item's data entry,
 * as a field the code reads (docs/superpowers/specs/
 * 2026-12-15-data-driven-rendering-design.md). These lists only shrink.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/** Rules still checked by name. Each goes when its behaviour is a field. */
const ALLOWED_RULE_NAMES = new Set([
  "blessings of the lady",
  "close order",
  "evasive",
  "fear",
  "horde",
  "if one head is severed",
  "immune to psychology",
  "impetuous",
  "large target",
  "magical attacks",
  "open order",
  "peasantry",
  "rallying cry",
  "random movement",
  "reserve move",
  "resolute",
  "skirmishers",
  "swiftstride",
  "terror",
  "the grail vow",
  "warband",
  "warriors of faith",
]);

/** Places that still read an item's or spell's effect text: `file: code` */
const EFFECT_TEXT_ALLOWED = new Set([
  "src/context/items.js: /bound spell/i.test(item.effect",
  "src/context/items.js: item.effect.includes(",
  "src/context/charge.js: /\\bImpetuous\\b/.test(i?.effect",
  "src/context/effects.js: /movement|move|fly|charge/i.test(e.effect",
  "src/context/effects.js: /the caster and their unit|the caster's unit/i.test(spell.effect",
  "src/parsers/profiles.js: item.effect?.toLowerCase().includes(",
  "src/context/combat-data.js: item.effect?.includes(",
]);

/** @returns {string[]} the code files the ratchet reads */
function codeFiles(/** @type {string} */ dir = "src") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory())
      return ["src/data", "src/test", "src/tools"].includes(p)
        ? []
        : codeFiles(p);
    return p.endsWith(".js") ? [p] : [];
  });
}

const FILES = codeFiles().map((file) => ({
  file,
  text: fs.readFileSync(file, "utf8"),
}));

describe("data drives the screens", () => {
  it("code names no rule outside ALLOWED_RULE_NAMES", () => {
    const found = FILES.flatMap(({ file, text }) =>
      [...text.matchAll(/hasRule\([^,()]*,\s*"([^"]+)"/g)].map(
        (m) => `${file}: "${m[1]}"`,
      ),
    ).filter((f) => !ALLOWED_RULE_NAMES.has(f.split(': "')[1].slice(0, -1)));
    expect(
      found,
      "add a field to the rule's data entry instead (see the design doc)",
    ).toEqual([]);
  });

  it("code reads no effect text outside EFFECT_TEXT_ALLOWED", () => {
    const pattern =
      /\/(?:[^/\n\\]|\\.)+\/[a-z]*\.test\([\w?.]*\.effect|[\w?.]*\.effect\??\.(?:toLowerCase\(\)\.)?includes\(/g;
    const found = FILES.flatMap(({ file, text }) =>
      [...text.matchAll(pattern)].map((m) => `${file}: ${m[0]}`),
    ).filter((f) => !EFFECT_TEXT_ALLOWED.has(f));
    expect(
      found,
      "give the item or spell a field instead of reading its effect text",
    ).toEqual([]);
  });

  it("the allow-lists hold nothing stale", () => {
    const all = FILES.map((f) => f.text).join("\n");
    const stale = [...ALLOWED_RULE_NAMES].filter(
      (n) => !all.includes(`"${n}"`),
    );
    const staleEffect = [...EFFECT_TEXT_ALLOWED].filter((entry) => {
      const [file, code] = entry.split(/: (.*)/s);
      return !fs.readFileSync(file, "utf8").includes(code);
    });
    expect([...stale, ...staleEffect]).toEqual([]);
  });
});
