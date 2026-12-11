/**
 * Rules and items as chips on the units they belong to, each opening a
 * bottom-sheet modal with what it does at this step. A few rules players
 * must not miss (Impetuous, Terror…) also show their text under the chips.
 *
 *   const info = stepInfo(army, "declare-charges", "movement");
 *   html += unitChips(info, unit.id);        // under a unit in a panel
 *   html += renderUnitsPanel(army, info);    // units no panel showed
 *
 * The modal is installed once (installInfoModal, in main.js) and opens any
 * [data-info] chip from what renderChip registered for it.
 */
import { panel } from "./panel.js";
import {
  yourRulesAt,
  inMagicPanel,
  opponentRulesIn,
} from "./special-rules-context.js";
import { itemShownAt } from "./items.js";
import { joinedCharacters } from "../utils/characters.js";
import { findRule } from "../data/special-rules.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import { isMachineWeaponRule, present } from "../helpers.js";
import { findMagicItem } from "../data/magic-items.js";
import { roleIcons } from "../utils/roles.js";
import { dataOf } from "../dom.js";

/** Rules whose chips stand out: Terror in red, Fear orange, Swiftstride
 * green, Ethereal ghost-white, Frenzy pink */
/** @type {Record<string, string>} */
const RULE_TINTS = {
  terror: "text-wh-red",
  // half way to Terror
  fear: "text-orange-400",
  swiftstride: "text-wh-phase-movement",
  ethereal: "text-slate-100",
  frenzy: "text-pink-400",
};

/**
 * An icon before the name, so they don't stand out by colour alone (red
 * and orange look alike to many colour-blind players)
 * @type {Record<string, string>}
 */
const RULE_ICONS = {
  terror: "\u{1F480}",
  fear: "\u{1F628}",
  swiftstride: "\u{1F4A8}",
  ethereal: "\u{1F47B}",
  frenzy: "\u{1F92A}",
};

/** @param {string} key - a chip's key */
const ruleIdOf = (key) => (key.startsWith("rule:") ? key.split(":")[1] : "");

/**
 * A must-not-miss rule's text under the chips: plain, readable text with
 * its name in bold and a coloured bar (Terror red)
 * @param {Chip} c
 */
function inlineLine(c) {
  const id = ruleIdOf(c.key);
  const icon = RULE_ICONS[id] ? `${RULE_ICONS[id]} ` : "";
  const bar = id === "terror" ? "border-wh-red" : "border-wh-phase-combat";
  return `<p class="text-[11px] text-wh-text/90 leading-snug mt-1 border-l-2 ${bar} pl-2" data-must-not-miss="${escapeAttr(id)}"><span class="font-semibold">${icon}${c.name}:</span> ${c.text}</p>`;
}

/** Rules whose text shows under the chips too: easy to forget, costly */
const MUST_NOT_MISS = new Set(["impetuous", "terror", "frenzy", "stupidity"]);

/** @type {Map<string, { title: string, kind: string, body: string, units: string[] }>} */
/**
 * A chip's sheet: its title, kind, text (HTML) and who has it
 * @typedef {{ title: string, kind: "rule" | "item" | "summary", body: string,
 *   units: string[] }} SheetEntry
 */
/** @type {Map<string, SheetEntry>} */
const registry = new Map();

/**
 * @typedef {{ key: string, name: string, kind: "rule" | "item" | "summary", text: string,
 *   table: Record<string, string>[] | null, units: string[], inline: boolean,
 *   note?: string,
 *   magic?: boolean, labels?: string[],
 *   itemType?: import("../types").MagicItemType }} Chip
 * units: who has it, as panels match it (model names); labels: the same
 * units as the sheet names them ("Mounted Yeomen x6")
 */

/**
 * Each unit's rules and items at a step of your turn, by the unit they
 * show on (a joined character's go on its unit)
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {import("../types").PhaseId} phaseId
 * @returns {Map<string, Chip[]>}
 */
export function stepInfo(army, stepId, phaseId) {
  const rules = yourRulesAt(army, stepId).filter(
    ({ unit, rule }) =>
      // casting rules live with the spells (Magic panel, combat cards)
      !inMagicPanel(rule, stepId) &&
      // the Reserve Move panel explains its own rule
      !(stepId === "reserve-moves" && rule.id === "reserve move") &&
      // in combat, not the war machine's own weapon rules (its crew fight)
      !(
        stepId === "choose-fight" && isMachineWeaponRule(unit, rule.displayName)
      ),
  );
  return collectInfo(
    army,
    rules,
    (item) =>
      itemShownAt(item, phaseId, stepId) &&
      // the Scoring step lists pledges in their own panel
      !(stepId === "scoring" && item.type === "pledge"),
  );
}

/**
 * Each unit's rules and items in a phase of your opponent's turn
 * @param {import("../types").Army} army
 * @param {{ id: import("../types").PhaseId, subPhases: { id: string }[] }} phase
 * @returns {Map<string, Chip[]>}
 */
export function opponentPhaseInfo(army, phase) {
  const rules = opponentRulesIn(army, phase).filter(
    ({ unit, rule }) =>
      !(phase.id === "combat" && isMachineWeaponRule(unit, rule.displayName)),
  );
  return collectInfo(army, rules, (item) => itemShownAt(item, phase.id, null));
}

/**
 * A rule as the unit has it, with its parameter: "Hatred (High Elves)",
 * "Armour Bane (1)"; the rule's own name if the unit's has none
 * @param {import("../types").Unit} unit
 * @param {import("../types").ResolvedRule} rule
 */
function nameOnUnit(unit, rule) {
  const base = (/** @type {string} */ n) =>
    n
      .replace(/\s*\(.*\)\s*$/, "")
      .replace(/^\*+|\*+$/g, "")
      .trim()
      .toLowerCase();
  const own = (unit.specialRules || []).find(
    (r) =>
      r?.displayName &&
      /\(.+\)/.test(r.displayName) &&
      base(r.displayName) === base(rule.displayName),
  );
  return own
    ? own.displayName.replace(/^\*+|\*+$/g, "").trim()
    : rule.displayName;
}

/**
 * Rule entries and items as chips, by the unit they show on (a joined
 * character's on its unit)
 * @param {import("../types").Army} army
 * @param {{ unit: import("../types").Unit, rule: import("../types").ResolvedRule, phase: import("../types").RulePhase }[]} rules
 * @param {(item: any) => boolean} itemShown
 * @returns {Map<string, Chip[]>}
 */
function collectInfo(army, rules, itemShown) {
  const { joinedTo } = joinedCharacters(army);
  /** @type {Map<string, string>} */
  const hostOf = new Map();
  for (const u of army.units) {
    hostOf.set(u.id, u.id);
    for (const c of joinedTo(u.id)) hostOf.set(c.id, u.id);
  }
  /** @type {Map<string, Chip[]>} */
  const byHost = new Map();
  /** @param {import("../types").Unit} unit @param {Chip} chip */
  const add = (unit, chip) => {
    const host = hostOf.get(unit.id) ?? unit.id;
    let list = byHost.get(host);
    if (!list) {
      list = [];
      byHost.set(host, list);
    }
    const label = plainLabel(unit);
    const same = list.find((c) => c.key === chip.key);
    if (same) {
      if (!same.units.includes(unit.name)) same.units.push(unit.name);
      if (!same.labels?.includes(label)) same.labels?.push(label);
      return;
    }
    // one chip per rule: a rule with an entry for each step of the phase
    // (Peasantry in Start of Turn and Command) shows both texts in one
    const named = list.find(
      (c) => c.kind === chip.kind && c.name === chip.name,
    );
    if (named) {
      if (chip.text && !named.text.includes(chip.text))
        named.text = named.text ? `${named.text} ${chip.text}` : chip.text;
      named.table ??= chip.table;
      named.inline ||= chip.inline;
      if (!named.units.includes(unit.name)) named.units.push(unit.name);
      if (!named.labels?.includes(label)) named.labels?.push(label);
      return;
    }
    list.push({ ...chip, units: [unit.name], labels: [label] });
  };
  for (const { unit, rule, phase } of rules) {
    const name = nameOnUnit(unit, rule);
    add(unit, {
      // its value too: "Stomp Attacks (D6)" and "(D3)" are two chips
      key: `rule:${rule.id}:${phase.subPhaseId}${valueOf(name)}:${phase.description ?? ""}`.slice(
        0,
        200,
      ),
      name,
      kind: "rule",
      text: phase.description ?? rule.description ?? "",
      table: phase.table ?? null,
      units: [],
      inline: rule.id != null && MUST_NOT_MISS.has(rule.id),
      magic: Boolean(rule.magic),
    });
  }
  for (const unit of army.units)
    for (const item of unit.magicItems || []) {
      if (!item || !itemShown(item)) continue;
      add(unit, {
        key: `item:${item.name}`,
        name: item.name,
        kind: "item",
        itemType: item.type,
        text: item.effect ?? "",
        table: null,
        units: [],
        inline: false,
        // against spells: Dispel Scroll, Oaken Stave, Lodestones
        magic:
          item.type === "arcane-item" ||
          Boolean(item.boundSpell) ||
          item.mr != null,
      });
    }
  return byHost;
}

/**
 * A rule name's value for its chip key, "(D3+1)" of "Stomp Attacks (D3+1)",
 * so units with different values don't share one sheet
 * @param {string} name
 */
const valueOf = (name) => name.match(/\s*(\([^)]*\))$/)?.[1] ?? "";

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
    body: `<p>${chip.text}</p>${chip.table ? tableHtml(chip.table) : ""}${chip.note ? `<div class="mt-3">${chip.note}</div>` : ""}`,
    units,
  });
}

/**
 * One chip, registered for the modal
 * @param {Chip} chip
 */
export function renderChip(chip, { faint = false } = {}) {
  registerChip(chip);
  const ruleId = chip.kind === "rule" ? ruleIdOf(chip.key) : "";
  const glyph =
    chip.kind === "item" ? ITEM_ICONS[chip.itemType ?? ""] : RULE_ICONS[ruleId];
  const icon = glyph ? `${glyph} ` : "";
  // quiet: a word with a dotted underline; colour only where it matters
  // (Terror, Swiftstride, magic items); a weapon's rules fainter still
  const look =
    chip.kind === "item"
      ? "text-purple-300"
      : (RULE_TINTS[ruleId] ?? (faint ? "text-wh-muted/75" : "text-wh-muted"));
  return `<button type="button" data-info="${escapeAttr(chip.key)}" class="${CHIP_CLASS} ${look}">${icon}${chip.name}</button>`;
}

/**
 * Magic items, in the magic purple, by kind (✨ is Magical Attacks, so the
 * kind, not one sparkle)
 * @type {Record<string, string>}
 */
const ITEM_ICONS = {
  weapon: "\u2694\uFE0F",
  armour: "\u{1F6E1}\uFE0F",
  talisman: "\u{1F9FF}",
  "arcane-item": "\u{1F52E}",
  "enchanted-item": "\u{1F48D}",
  banner: "\u{1F6A9}",
  standard: "\u{1F6A9}",
  virtue: "\u269C\uFE0F",
  pledge: "\u{1F4DC}",
};

/** A tappable rule or item, drawn as a quiet underlined word */
const CHIP_CLASS =
  "inline-flex items-center text-[11px] leading-tight underline decoration-dotted underline-offset-3 hover:text-wh-text";

/** The step being rendered (your turn, a chip step), for its panels */
/** @type {Map<string, Chip[]> | null} */
let current = null;

/** @param {Map<string, Chip[]> | null} info */
export function setStepInfo(info) {
  current = info;
}

/** The chips for the step being rendered, or null (show text as before) */
export function getStepInfo() {
  return current;
}

/** Units whose chips some panel has shown this render */
const covered = new Set();

/**
 * A panel showed this unit's chips its own way (a combat card)
 * @param {string} hostId
 */
export function cover(hostId) {
  covered.add(hostId);
}

/**
 * A chip for a rule or item a panel names that has no entry at this step
 * (a mount's Counter Charge, a vow): its general description
 * @param {string} name
 * @param {string} owner
 * @param {string} [label] - the owner as the sheet names it
 * @param {string} [weapon] - the weapon the rule comes from, when the unit
 *   has it only through that weapon
 * @returns {Chip | null}
 */
export function plainChip(name, owner, label = owner, weapon = "") {
  const base = name.replace(/\s*\(.*\)$/, "");
  const rule = findRule(base);
  if (rule) {
    // a rule with only per-phase text still opens with that text
    const text =
      rule.description ??
      rule.phases
        .map((p) => (typeof p === "object" ? p.description : undefined))
        .find(Boolean) ??
      "";
    return {
      key: `rule:${rule.id}:plain${valueOf(name)}${weapon ? `:from:${weapon}` : ""}`,
      name,
      kind: "rule",
      text: weapon && text ? `From ${weapon}: ${text}` : text,
      table: null,
      units: [owner],
      labels: [label],
      inline: MUST_NOT_MISS.has(rule.id),
    };
  }
  const item = findMagicItem(base);
  if (item)
    return {
      key: `item:${item.name}`,
      name,
      kind: "item",
      itemType: item.type,
      text: item.effect ?? "",
      table: null,
      units: [owner],
      labels: [label],
      inline: false,
    };
  return null;
}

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

/** Chips a panel showed on their own (the Magic panel), as host|key */
const shownChips = new Set();

/**
 * A panel showed this chip of the unit's (the Magic panel): the unit's
 * other panels leave it out
 * @param {string} hostId
 * @param {string} key
 */
export function markShown(hostId, key) {
  shownChips.add(`${hostId}|${key}`);
}

/**
 * A panel shows this rule or item of the unit's its own way (a toggle on
 * Start of Turn Rolls or Command Abilities): the step's chip for it,
 * marked shown so the Units panel leaves it out; null off a chip step or
 * if the step has no chip of that name
 * @param {string} hostId - the unit it shows on (a joined character's
 *   unit)
 * @param {string} name - the rule's or item's name
 * @returns {Chip | null}
 */
export function claimChip(hostId, name) {
  const info = getStepInfo();
  if (!info) return null;
  const want = name.toLowerCase();
  const chip = (info.get(hostId) ?? []).find(
    (c) =>
      c.name.toLowerCase() === want ||
      c.name.replace(/\s*\(.*\)$/, "").toLowerCase() === want,
  );
  if (!chip) return null;
  markShown(hostId, chip.key);
  return chip;
}

/**
 * The unit's chips no panel has shown on their own yet
 * @param {Map<string, Chip[]>} info
 * @param {string} hostId
 */
export function remainingChips(info, hostId) {
  return (info.get(hostId) ?? []).filter(
    (c) => !shownChips.has(`${hostId}|${c.key}`),
  );
}

/** Start a render: no units covered yet */
export function resetCoverage() {
  covered.clear();
  registry.clear();
  shownChips.clear();
}

/**
 * A unit's chips (and the must-not-miss rules' text), for under its name
 * @param {Map<string, Chip[]>} info - from stepInfo
 * @param {string} hostId
 * @param {{ skip?: (chip: Chip) => boolean }} [opts] - chips the panel
 *   already shows another way
 */
export function unitChips(info, hostId, { skip = () => false } = {}) {
  covered.add(hostId);
  const chips = remainingChips(info, hostId).filter((c) => !skip(c));
  if (chips.length === 0) return "";
  const inline = chips.filter((c) => c.inline && c.text);
  return `
    <div class="flex flex-wrap gap-x-3 gap-y-1 mt-1" data-chips>${chips.map((c) => renderChip(c)).join("")}</div>
    ${inline.map(inlineLine).join("")}`;
}

/**
 * A unit's chips on a chip step (nothing on other steps)
 * @param {string} hostId
 */
export function stepUnitChips(hostId) {
  const info = getStepInfo();
  return info ? unitChips(info, hostId) : "";
}

/**
 * Units with rules or items at this step that no panel showed
 * @param {import("../types").Army} army
 * @param {Map<string, Chip[]>} info
 * @param {string} [title]
 * @param {{ extra?: (unit: import("../types").Unit) => string }} [opts] -
 *   extra: more for a unit's row (a War Hydra's Wounds lost on Command)
 */
export function renderUnitsPanel(
  army,
  info,
  title = "Units",
  { extra = () => "" } = {},
) {
  const rest = army.units.filter(
    (u) => remainingChips(info, u.id).length && !covered.has(u.id),
  );
  if (rest.length === 0) return "";
  return panel(
    "rules",
    title,
    `<div class="space-y-1">${rest
      .map(
        (u) => `
      <div class="p-2 rounded bg-wh-card text-sm">
        <span class="text-wh-text font-semibold">${unitLabel(u)}${roleIcons(u)}</span>
        ${unitChips(info, u.id)}
        ${extra(u)}
      </div>`,
      )
      .join("")}</div>`,
  );
}

/**
 * Chips for names a panel already has (a combat card's rules and items),
 * looked up in the step's info or, failing that, described plainly
 * @param {Chip[]} available - the unit's chips at this step
 * @param {string[]} names
 * @param {(name: string) => Chip | null} [fallback]
 */
export function chipsForNames(available, names, fallback = () => null) {
  return names
    .map((name) => {
      const base = name.replace(/\s*\(.*\)$/, "").toLowerCase();
      const chip = available.find(
        (c) =>
          c.name.toLowerCase() === name.toLowerCase() ||
          c.name.toLowerCase() === base,
      );
      // keep the unit's own parameter: "Hatred (High Elves)", not "Hatred"
      return chip ? { ...chip, name } : fallback(name);
    })
    .filter(present);
}

/** @param {Record<string, string>[]} rows */
function tableHtml(rows) {
  const keys = Object.keys(rows[0] || {});
  return `<table class="w-full text-xs mt-2 border border-wh-border">
    <thead><tr>${keys.map((k) => `<th class="p-1.5 border border-wh-border text-left">${k}</th>`).join("")}</tr></thead>
    <tbody>${rows
      .map(
        (r) =>
          `<tr>${Object.values(r)
            .map(
              (v) =>
                `<td class="p-1.5 border border-wh-border align-top text-wh-muted">${v}</td>`,
            )
            .join("")}</tr>`,
      )
      .join("")}</tbody>
  </table>`;
}

/** @param {string} s */
export const escapeAttr = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/**
 * The modal: a sheet from the bottom of the screen with a chip's rule or
 * item. Closes on ✕, a tap outside it, or Escape.
 */
export function installInfoModal() {
  document.addEventListener("click", (e) => {
    const chip = /** @type {HTMLElement} */ (e.target).closest?.("[data-info]");
    if (!chip) return;
    const entry = registry.get(
      dataOf(/** @type {HTMLElement} */ (chip), "info"),
    );
    if (entry) openSheet(entry);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSheet();
  });
}

function closeSheet() {
  document.getElementById("info-sheet")?.remove();
}

/** @param {SheetEntry} entry */
function openSheet({ title, kind, body, units }) {
  closeSheet();
  const sheet = document.createElement("div");
  sheet.id = "info-sheet";
  sheet.className = "fixed inset-0 z-50 flex items-end justify-center";
  sheet.innerHTML = `
    <div class="absolute inset-0 bg-black/60" data-close></div>
    <div role="dialog" aria-modal="true" aria-labelledby="info-sheet-title"
      class="relative w-full max-w-2xl max-h-[75dvh] overflow-y-auto rounded-t-2xl border border-wh-border bg-wh-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="text-[10px] uppercase tracking-wide text-wh-muted">${kind === "item" ? "Magic item" : kind === "summary" ? "Combat result" : "Special rule"}</div>
          <h3 id="info-sheet-title" class="text-lg text-wh-accent">${title}</h3>
        </div>
        <button type="button" data-close class="w-9 h-9 rounded-full border border-wh-border text-wh-muted hover:text-wh-text" aria-label="Close">✕</button>
      </div>
      <div class="text-sm text-wh-text mt-2 leading-relaxed">${body}</div>
      ${units.length ? `<p class="text-xs text-wh-muted mt-3">${units.join(", ")}</p>` : ""}
    </div>`;
  sheet.addEventListener("click", (e) => {
    if (/** @type {HTMLElement} */ (e.target).closest("[data-close]"))
      closeSheet();
  });
  document.body.appendChild(sheet);
  /** @type {HTMLElement} */ (
    sheet.querySelector("button[data-close]")
  ).focus();
}

/**
 * An icon that opens a rule in the sheet (the 🎺 opens the musician's rule
 * for the step)
 * @param {string} ruleName - a rule the app knows ("Quick Time")
 * @param {string} icon
 * @param {string} title - the tooltip and accessible name
 * @param {string} [owner] - who has it, for the sheet
 */
export function ruleIcon(ruleName, icon, title, owner = "") {
  const chip = plainChip(ruleName, owner);
  if (!chip)
    return `<span title="${title}" aria-label="${title}">${icon}</span>`;
  registerChip(chip);
  return `<button type="button" data-info="${escapeAttr(chip.key)}" title="${title}" aria-label="${title}" class="hover:brightness-125">${icon}</button>`;
}
