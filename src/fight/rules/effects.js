/**
 * What a side's rules do in this fight, read from their `fight` data: which
 * hold now, for which of its attacks, and which the odds leave out
 */
import { findRule } from "../../data/special-rules.js";
import { mountKind } from "../../parsers/mounts.js";
import { normaliseRuleName } from "../../utils/rules.js";

/** @typedef {import("../../data/types").FightEffect} FightEffect */
/** @typedef {import("../types").NotCounted} NotCounted */

/**
 * Whose attacks an effect is on: null for all, a role, the rider's own (not
 * its crew's), or those of fighters by name
 * @typedef {null | "rider" | "mount" | "self" | { names: string[] }} By
 */

/** An effect that holds, and the number in its rule's brackets
 * @typedef {{ effect: FightEffect, value: string | null, by: By }} Active */

/** A rule as written on a unit or weapon, with its data
 * @typedef {{ name: string, rule: import("../../data/types").SpecialRule | import("../../types").ResolvedRule | undefined, by?: By }} Named */

/** The armies a Hatred may name, as the lists' slugs @type {Record<string, string>} */
const HATED = {
  beastmen: "beastmen-brayherds",
  "beastmen brayherds": "beastmen-brayherds",
  "dark elves": "dark-elves",
  dwarfs: "dwarfen-mountain-holds",
  "high elves": "high-elf-realms",
  "orcs & goblins": "orc-and-goblin-tribes",
  skaven: "skaven",
  "warriors of chaos": "warriors-of-chaos",
  "wood elves": "wood-elf-realms",
};

const NUMBER = /^[+-]?\d*(D[36])?(\+\d+)?\+?$/;
/** Words in brackets that say nothing about the fight */
const ASIDE = /^replaces |per 1000 points$/i;

/**
 * Whether the enemy is one of those hated: null when a name isn't known
 * @param {string[]} names
 * @param {import("../../types").Unit} enemy
 */
function hates(names, enemy) {
  const lower = names.map((n) => n.toLowerCase());
  if (lower.some((n) => n === "all enemies" || HATED[n] === enemy.army))
    return true;
  return lower.every((n) => n in HATED) ? false : null;
}

/**
 * What a rule's brackets say: "(1, Cold One only)" is a number and whose
 * @param {string} name
 * @param {string[]} fighters - names it may give, lower case
 */
function readBrackets(name, fighters) {
  const parts = [...name.matchAll(/\(([^)]*)\)/g)]
    .flatMap((m) => m[1].split(","))
    .map((p) => p.trim())
    .filter((p) => p && !ASIDE.test(p));
  const said = {
    value: /** @type {string | null} */ (null),
    by: /** @type {By} */ (null),
    vsCharger: false,
    rest: /** @type {string[]} */ ([]),
  };
  for (const part of parts) {
    const only = part.match(/^(.*?)s? only$/i)?.[1];
    if (NUMBER.test(part)) said.value = part.replace(/^[+-]/, "");
    else if (/^(riders?|handlers?|crew)( only)?$/i.test(part))
      said.by = "rider";
    else if (/^mounts?( only)?$/i.test(part)) said.by = "mount";
    else if (part === "vs charging enemies only") said.vsCharger = true;
    else if (only) said.by = { names: named(only.toLowerCase(), fighters) };
    else said.rest.push(part);
  }
  return said;
}

/** The fighters with this name, or else with it in theirs ("Cold One" is
 * the mount, not the Cold One Knight) @param {string} name @param {string[]} fighters */
function named(name, fighters) {
  const own = fighters.filter((f) => f === name || f === `${name}s`);
  return own.length ? own : fighters.filter((f) => f.includes(name));
}

/**
 * @param {FightEffect["when"]} when
 * @param {import("../types").Situation} now
 */
function holds(when, { charged, wasCharged }) {
  if (when === "charging") return charged > 0;
  if (when === "charging 3") return charged === 3;
  if (when === "not charging") return charged === 0;
  return when === "charged" ? wasCharged : true;
}

/** Whether a rule acts in a combat, so leaving it out matters
 * @param {NonNullable<Named["rule"]>} rule */
const actsInCombat = (rule) =>
  Boolean(rule.combatCard) ||
  (rule.phases ?? []).some(
    (p) => (typeof p === "string" ? p : p.subPhaseId) === "choose-fight",
  );

/** A rule's or item's effects as a list (an empty one without any)
 * @param {import("../../data/types").Fight} fight @returns {FightEffect[]} */
export const listOf = (fight) =>
  typeof fight === "string" ? [] : [fight].flat();

/**
 * One rule's effects now
 * @param {Named} named
 * @param {import("../types").Situation} now
 * @param {string[]} fighters - names a bracket may give, lower case
 * @returns {{ active: Active[], known: boolean }}
 */
function read({ name, rule, by }, now, fighters) {
  // one the app doesn't know may do anything
  if (!rule || rule.fight === "left out") return { active: [], known: false };
  if (!rule.fight) return { active: [], known: !actsInCombat(rule) };
  const effects = listOf(rule.fight);
  if (!effects.length) return { active: [], known: true };
  const said = readBrackets(name, fighters);
  if (typeof said.by === "object" && said.by && !said.by.names.length)
    return { active: [], known: false };
  const hated = effects.some((e) => e.when === "hated");
  const isHated = hated ? hates(said.rest, now.enemy) : true;
  if (isHated === null || (!hated && said.rest.length))
    return { active: [], known: false };
  if (!isHated || (said.vsCharger && !now.wasCharged))
    return { active: [], known: true };
  const whose = said.by ?? (rule.riderOnly ? "rider" : (by ?? null));
  return {
    active: effects
      .filter((e) => holds(e.when, now))
      .map((effect) => ({ effect, value: said.value, by: whose })),
    known: true,
  };
}

/**
 * The effects of rules that hold now, and the rules left out
 * @param {Named[]} rules
 * @param {import("../types").Situation} now
 * @param {string[]} fighters
 * @returns {{ active: Active[], notCounted: NotCounted[] }}
 */
export function effectsOf(rules, now, fighters) {
  const each = rules.map((r) => ({ ...r, ...read(r, now, fighters) }));
  return {
    active: each.flatMap((r) => r.active),
    notCounted: each
      .filter((r) => !r.known)
      .map((r) => ({ name: r.name, ruleId: r.rule?.id ?? null })),
  };
}

/**
 * A weapon's or unit's rules by name, with their data
 * @param {string[]} names
 * @param {string | null | undefined} version
 * @returns {Named[]}
 */
export const namedRules = (names, version) =>
  names.map((name) => ({
    name,
    rule: findRule(normaliseRuleName(name), version),
  }));

/**
 * A unit's rules and its mount's. A character's are its own alone unless
 * it rides as cavalry, when they and its mount's are both's (Split Profile)
 * @param {import("../../types").Unit} unit
 * @returns {Named[]}
 */
export function rulesWritten(unit) {
  const kind = mountKind(unit.mount ?? null);
  const own = (unit.specialRules ?? []).map((r) => ({
    name: r.displayName ?? r.id ?? "",
    rule:
      findRule(r.id ?? "", unit.rulesVersion) ??
      findRule(normaliseRuleName(r.displayName ?? ""), unit.rulesVersion),
    by: /** @type {By} */ (kind && kind !== "cavalry" ? "self" : null),
  }));
  const mounts = namedRules(unit.mount?.rules ?? [], unit.rulesVersion).map(
    (r) => ({
      ...r,
      by: /** @type {By} */ (
        kind === "cavalry" && r.rule?.mountChargeRule ? null : "mount"
      ),
    }),
  );
  const all = [...own, ...mounts];
  const replaced = new Set(all.flatMap((r) => r.rule?.joinRules?.replaces));
  return all.filter((r) => !replaced.has(r.rule?.id ?? undefined));
}

/**
 * What its magic items do; those of a champion's own are left out
 * @param {import("../../types").Unit} unit
 * @param {import("../types").Situation} now
 * @param {"banners" | "others"} which - a banner is the whole unit's
 * @returns {{ active: Active[], notCounted: NotCounted[] }}
 */
export function itemEffects(unit, now, which) {
  const inCombat = (unit.magicItems ?? []).filter(
    // a weapon's effects are its strikes'
    (i) =>
      i.type !== "weapon" &&
      (i.type === "banner") === (which === "banners") &&
      (i.fight || i.phases?.includes("combat")),
  );
  /** @param {typeof inCombat[number]} item */
  const counted = (item) =>
    Boolean(item.fight) && item.fight !== "left out" && !item.championOnly;
  return {
    active: inCombat
      .filter(counted)
      .flatMap((i) => listOf(i.fight ?? "none"))
      .filter((e) => holds(e.when, now))
      .map((effect) => ({ effect, value: null, by: null })),
    notCounted: inCombat
      .filter((i) => !counted(i))
      .map((i) => ({ name: i.name, ruleId: null })),
  };
}

/** A weapon's own effects now @param {import("../../data/types").Fight | undefined} fight
 * @param {import("../types").Situation} now @returns {Active[]} */
export const weaponEffects = (fight, now) =>
  listOf(fight ?? "none")
    .filter((e) => holds(e.when, now))
    .map((effect) => ({ effect, value: null, by: null }));
