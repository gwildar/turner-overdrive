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
  // each a rule checked for its own effect, not a behaviour other rules share
  "close order", // the formation that rules out Skirmish-only joining
  "evasive", // the defence table's own column
  "fear", // Terror includes Fear: the opponent's list adds it
  "horde", // its own rank bonus
  "impetuous", // the field hasRuleWith reads is named for the rule
  "large target", // its own line on the combat card
  "peasantry", // its own Leadership table (ldFromRules)
  "random movement", // its own move roll
  "reserve move", // the Reserve Moves panel explains it, so no chip
  "resolute", // its own Flee roll
  "skirmishers", // a list option of that name (army validation)
  "swiftstride", // its own charge and Flee rolls
  "terror", // Terror includes Fear
  "warband", // its own Leadership with ranks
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

/**
 * Files that still draw unit cards of their own, not through src/widgets/
 * (docs/superpowers/specs/2026-12-15-shared-blocks-design.md). Only shrinks.
 */
const PANEL_MARKUP_PENDING = new Set([
  "src/context/charge.js", // until Task 3
  "src/context/chips.js", // until Task 4
  "src/context/combat-weapons.js", // until Task 8
  "src/context/effects.js", // until Task 4
  "src/context/flee.js", // until Task 3
  "src/context/items.js", // until Task 4
  "src/context/losses.js", // until Task 10
  "src/context/magic.js", // until Task 6
  "src/context/movement.js", // until Task 2
  "src/context/random-mover.js", // until Task 3
  "src/context/shooting.js", // until Task 5
  "src/context/special-rules-context.js", // until Task 4
  "src/screens/deployment.js", // until Task 11
  "src/screens/unit-assignment.js", // until Task 11
]);

/** Screens with no unit list: setup forms (the design's non-goals) */
const PANEL_MARKUP_OUTSIDE = new Set([
  "src/screens/scenario-setup.js",
  "src/screens/setup.js",
]);

/** A hand-drawn card: a div both rounded and on the card ground */
const CARD = /<div class="[^"]*(rounded[^"]*bg-wh-card|bg-wh-card[^"]*rounded)/;

describe("data drives the screens", () => {
  it("only src/widgets/ draws unit cards", () => {
    const found = FILES.filter(
      ({ file, text }) =>
        !file.startsWith("src/widgets/") &&
        CARD.test(text) &&
        !PANEL_MARKUP_PENDING.has(file) &&
        !PANEL_MARKUP_OUTSIDE.has(file),
    ).map(({ file }) => file);
    expect(found, "describe the panel; let src/widgets/ draw it").toEqual([]);
  });

  it("no pending file is already done", () => {
    const done = [...PANEL_MARKUP_PENDING].filter(
      (file) => !CARD.test(FILES.find((f) => f.file === file)?.text ?? ""),
    );
    expect(done, "take it off PANEL_MARKUP_PENDING").toEqual([]);
  });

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

  it("code reads no item's or spell's effect text", () => {
    const pattern =
      /\/(?:[^/\n\\]|\\.)+\/[a-z]*\.test\([\w?.]*\.effect|[\w?.]*\.effect\??\.(?:toLowerCase\(\)\.)?includes\(/g;
    const found = FILES.flatMap(({ file, text }) =>
      [...text.matchAll(pattern)].map((m) => `${file}: ${m[0]}`),
    );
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
    expect(stale).toEqual([]);
  });
});
