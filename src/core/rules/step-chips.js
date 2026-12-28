/**
 * Which rules and items apply at a step, as chips on the units they
 * belong to (stepInfo, opponentPhaseInfo), and a chip for a rule a panel
 * names (plainChip). Drawing them is widgets/chip.js; which a panel has
 * shown is core/views/chip-coverage.js.
 *
 *   const info = stepInfo(army, "declare-charges", "movement");
 */
import { itemTypeEntry } from "../../data/item-types.js";
import { yourRulesAt, inMagicPanel, opponentRulesIn } from "./rules-at-step.js";
import { itemShownAt } from "./items.js";
import { joinedCharacters } from "./characters.js";
import { findRule } from "../../data/special-rules.js";
import { plainLabel } from "../../utils/unit-name.js";
import {
  isMachineWeaponRule,
  normaliseRuleName,
  ruleKey,
} from "../../utils/rules.js";
import { present } from "../../utils/present.js";
import { findMagicItem } from "../../data/magic-items.js";
import { withoutFootnote } from "../../utils/kit.js";

/** @typedef {import("../../widgets/types").Chip} Chip */

/**
 * Each unit's rules and items at a step of your turn, by the unit they
 * show on (a joined character's go on its unit)
 * @param {import("../../types").Army} army
 * @param {string} stepId
 * @param {import("../../types").PhaseId} phaseId
 * @param {import("../../state.js").GameState} game
 * @returns {Map<string, Chip[]>}
 */
export function stepInfo(army, stepId, phaseId, game) {
  const rules = yourRulesAt(army, stepId, game).filter(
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
    game,
    (item) =>
      itemShownAt(item, phaseId, stepId) &&
      // the Scoring step lists pledges in their own panel
      !(stepId === "scoring" && item.type === "pledge"),
  );
}

/**
 * Each unit's rules and items in a phase of your opponent's turn
 * @param {import("../../types").Army} army
 * @param {{ id: import("../../types").PhaseId, subPhases: { id: string }[] }} phase
 * @param {import("../../state.js").GameState} game
 * @returns {Map<string, Chip[]>}
 */
export function opponentPhaseInfo(army, phase, game) {
  const rules = opponentRulesIn(army, phase, game).filter(
    ({ unit, rule }) =>
      !(phase.id === "combat" && isMachineWeaponRule(unit, rule.displayName)),
  );
  return collectInfo(army, rules, game, (item) =>
    itemShownAt(item, phase.id, null),
  );
}

/**
 * A rule as the unit has it, with its parameter: "Hatred (High Elves)",
 * "Armour Bane (1)"; the rule's own name if the unit's has none
 * @param {import("../../types").Unit} unit
 * @param {import("../../types").ResolvedRule} rule
 */
function nameOnUnit(unit, rule) {
  const own = (unit.specialRules || []).find(
    (r) =>
      r?.displayName &&
      /\(.+\)/.test(r.displayName) &&
      ruleKey(r.displayName) === ruleKey(rule.displayName),
  );
  return own ? withoutFootnote(own.displayName) : rule.displayName;
}

/**
 * Which unit each model's chips show on: its own, or the unit a character
 * joined
 * @param {import("../../types").Army} army
 * @param {import("../../state.js").GameState} game
 * @returns {Map<string, string>}
 */
function hostsOf(army, game) {
  const { joinedTo } = joinedCharacters(army, {}, game);
  const hostOf = new Map();
  for (const u of army.units) {
    hostOf.set(u.id, u.id);
    for (const c of joinedTo(u.id)) hostOf.set(c.id, u.id);
  }
  return hostOf;
}

/**
 * A chip on a unit's list: one per rule, so a unit's model adds its name
 * to a chip already there. A rule with an entry for each step of the phase
 * (Peasantry in Start of Turn and Command) shows both texts in one
 * @param {Chip[]} list - changed in place
 * @param {import("../../types").Unit} unit
 * @param {Chip} chip
 */
function addChip(list, unit, chip) {
  const label = plainLabel(unit);
  /** @param {Chip} c */
  const andThisUnit = (c) => {
    if (!c.units.includes(unit.name)) c.units.push(unit.name);
    if (!c.labels?.includes(label)) c.labels?.push(label);
  };
  const same = list.find((c) => c.key === chip.key);
  if (same) return andThisUnit(same);
  const named = list.find((c) => c.kind === chip.kind && c.name === chip.name);
  if (named) {
    if (chip.text && !named.text.includes(chip.text))
      named.text = named.text ? `${named.text} ${chip.text}` : chip.text;
    named.table ??= chip.table;
    named.inline ||= chip.inline;
    return andThisUnit(named);
  }
  list.push({ ...chip, units: [unit.name], labels: [label] });
}

/**
 * Rule entries and items as chips, by the unit they show on (a joined
 * character's on its unit)
 * @param {import("../../types").Army} army
 * @param {{ unit: import("../../types").Unit, rule: import("../../types").ResolvedRule, phase: import("../../data/types").RulePhase }[]} rules
 * @param {import("../../state.js").GameState} game
 * @param {(item: any) => boolean} itemShown
 * @returns {Map<string, Chip[]>}
 */
function collectInfo(army, rules, game, itemShown) {
  const hostOf = hostsOf(army, game);
  /** @type {Map<string, Chip[]>} */
  const byHost = new Map();
  /** @param {import("../../types").Unit} unit @param {Chip} chip */
  const add = (unit, chip) => {
    const host = hostOf.get(unit.id) ?? unit.id;
    let list = byHost.get(host);
    if (!list) {
      list = [];
      byHost.set(host, list);
    }
    addChip(list, unit, chip);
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
      inline: Boolean(rule.mustNotMiss),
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
          Boolean(itemTypeEntry(item.type)?.withSpells) ||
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
 * A chip for a rule or item a panel names that has no entry at this step
 * (a mount's Counter Charge, a vow): its general description
 * @param {string} name
 * @param {object} of
 * @param {string} [of.owner]
 * @param {string} [of.label] - the owner as the sheet names it
 * @param {string} [of.weapon] - the weapon the rule comes from, when the
 *   unit has it only through that weapon
 * @param {string | null | undefined} of.version - the army's rulesVersion
 * @returns {Chip | null}
 */
export function plainChip(
  name,
  { owner = "", label = owner, weapon = "", version },
) {
  const base = normaliseRuleName(name);
  const rule = findRule(base, version);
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
      inline: Boolean(rule.mustNotMiss),
    };
  }
  const item = findMagicItem(base);
  return item ? { ...itemChip(item, owner), name, labels: [label] } : null;
}

/**
 * An item's chip, by the item: a rule can have the same name (Favour of
 * the Gods)
 * @param {Pick<import("../../data/types").MagicItem, "name" | "type" | "effect">} item
 * @param {string} owner
 * @returns {Chip}
 */
export const itemChip = (item, owner) => ({
  key: `item:${item.name}`,
  name: item.name,
  kind: "item",
  itemType: item.type,
  text: item.effect ?? "",
  table: null,
  units: [owner],
  labels: [owner],
  inline: false,
});

/**
 * Whether the app has a rule or item of this name, to open
 * @param {string} name
 */
export const hasChip = (name) => plainChip(name, { version: null }) !== null;

/**
 * A weapon's items (a runic weapon's runes) as chips that open their
 * sheets: "Rune of Fury ×2" opens Rune of Fury
 * @param {string[]} names
 * @param {{ owner: string, version: string | null | undefined }} of - version:
 *   the army's rulesVersion
 * @returns {Chip[]}
 */
export function itemChips(names, { owner, version }) {
  return names.flatMap((name) => {
    const chip = plainChip(name.replace(/ ×\d+$/, ""), { owner, version });
    return chip ? [{ ...chip, name }] : [];
  });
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
      const base = ruleKey(name);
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

/**
 * A weapon's rules (names, as its data gives them): each the app knows as a
 * chip that opens it, named as written ("Armour Bane (1)"); one it has no
 * text for stays as text
 * @param {string[]} rules
 * @param {string | null | undefined} version - the army's rulesVersion
 * @returns {{ chips: Chip[], rest: string[] }}
 */
export function chipsOrText(rules, version) {
  /** @type {Chip[]} */
  const chips = [];
  /** @type {string[]} */
  const rest = [];
  for (const rule of rules) {
    const chip = plainChip(rule, { version });
    if (chip) chips.push({ ...chip, name: rule });
    else rest.push(rule);
  }
  return { chips, rest };
}
