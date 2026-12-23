/**
 * A chip: a rule or item drawn as a tappable word, registered for the info sheet; chips in a row, with the must-not-miss rules' text under them
 */
import { itemTypeEntry } from "../data/item-types.js";
import { renderRulesTable } from "./rules-table.js";
import { findAnyRule } from "../data/special-rules.js";

/** @typedef {import("./types").Chip} Chip */

/** @param {string} key - a chip's key */
const ruleIdOf = (key) => (key.startsWith("rule:") ? key.split(":")[1] : "");

/**
 * A must-not-miss rule's text under the chips: plain, readable text with
 * its name in bold and a coloured bar (Terror red)
 * @param {Chip} c
 */
function inlineLine(c) {
  const id = ruleIdOf(c.key);
  const rule = findAnyRule(id);
  const icon = rule?.icon ? `${rule.icon} ` : "";
  const bar = rule?.causesTerror ? "border-wh-red" : "border-wh-phase-combat";
  return `<p class="text-[11px] text-wh-text/90 leading-snug mt-1 border-l-2 ${bar} pl-2" data-must-not-miss="${escapeAttr(id)}"><span class="font-semibold">${icon}${c.name}:</span> ${c.text}</p>`;
}

/**
 * A chip's sheet: its title, kind, text (HTML) and who has it
 * @typedef {{ title: string, kind: "rule" | "item" | "summary" | "equipment", body: string,
 *   units: string[] }} SheetEntry
 */
/** @type {Map<string, SheetEntry>} */
const registry = new Map();

/**
 * What a chip's sheet shows, as its chip registered it
 * @param {string} key
 * @returns {SheetEntry | undefined}
 */
export const chipInfo = (key) => registry.get(key);

/** Forget every chip registered (a new step is being drawn) */
export const clearChipRegistry = () => registry.clear();

/**
 * Register a chip for the modal without drawing it (an icon that opens it)
 * @param {Chip} chip
 */
export function registerChip(chip) {
  // a chip drawn on several units: the sheet lists all of them
  const before = registry.get(chip.key)?.units ?? [];
  const units = [...before];
  for (const u of chip.labels ?? chip.units)
    if (u && !units.includes(u)) units.push(u);
  registry.set(chip.key, {
    title: chip.name,
    kind: chip.kind,
    body: `<p>${chip.text}</p>${chip.table ? renderRulesTable(chip.table) : ""}${chip.note ? `<div class="mt-3">${chip.note}</div>` : ""}`,
    units,
  });
}

/**
 * One chip, registered for the modal
 * @param {Chip} chip
 * @param {{ faint?: boolean, struck?: boolean, inLine?: boolean }} [opts] -
 *   faint: a weapon's rules; struck: lost (a banner with its Standard);
 *   inLine: in a line of text (a weapon's, a banner's), at its size
 */
export function renderChip(
  chip,
  { faint = false, struck = false, inLine = false } = {},
) {
  registerChip(chip);
  const rule = chip.kind === "rule" ? findAnyRule(ruleIdOf(chip.key)) : null;
  const glyph =
    chip.kind === "item" ? itemTypeEntry(chip.itemType)?.icon : rule?.icon;
  const icon = glyph ? `${glyph} ` : "";
  // quiet: a word with a dotted underline; colour only where it matters
  // (Terror, Swiftstride, magic items); a weapon's rules fainter still
  const look =
    chip.kind === "item"
      ? "text-wh-item"
      : (rule?.tint ?? (faint ? "text-wh-muted/75" : "text-wh-muted"));
  return `<button type="button" data-info="${escapeAttr(chip.key)}" class="${CHIP_CLASS} ${inLine ? "text-xs" : "text-[11px]"} ${look}${struck ? " line-through opacity-60" : ""}">${icon}${chip.name}</button>`;
}

/** A tappable rule or item, drawn as a quiet underlined word */
const CHIP_CLASS =
  "inline-flex items-center leading-tight underline decoration-dotted underline-offset-3 hover:text-wh-text";

/**
 * Chips as HTML, with the must-not-miss rules' text under them
 * @param {Chip[]} chips
 */
export function chipsHtml(chips) {
  if (chips.length === 0) return "";
  return `
    <div class="flex flex-wrap gap-x-3 gap-y-1 mt-1" data-chips>${chips.map((c) => renderChip(c)).join("")}</div>
    ${chips
      .filter((c) => c.inline && c.text)
      .map(inlineLine)
      .join("")}`;
}

/** @param {string} s */
export const escapeAttr = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
