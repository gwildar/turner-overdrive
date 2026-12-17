import { currentGame } from "../../state.js";
import { canShoot, normaliseRuleName } from "../../utils/rules.js";
import { getRuleset } from "../../parsers/resolve.js";
import { casualtiesOf } from "./casualties.js";
import { activeEffects } from "./effects.js";
import { troopTypesOf } from "../../utils/unit-profile.js";

/**
 * Whether any of a unit's companions are left (Orion's Hounds)
 * @param {import("../../types").Unit} unit
 * @param {import("../../state.js").GameState} game
 */
const companionsLeft = (unit, game) =>
  (casualtiesOf(unit, {}, game).companions?.left ?? 0) > 0;

/**
 * A rule's text for a step, with the units that have it.
 * @typedef {{ ruleName: string, description: string, table: import("../../data/types").RulesTable | null, units: string[] }} RuleGroup
 */

/**
 * A step's entry of a rule, with its text
 * @typedef {import("../../data/types").RulePhase & { description: string }} PhaseEntry
 */

/**
 * A rule with every phase as a { subPhaseId, description, … } entry
 * @typedef {Omit<import("../../types").ResolvedRule, "phases"> & { phases: PhaseEntry[] }} RuleWithEntries
 */

/**
 * A rule with every phase as a { subPhaseId, description, … } entry.
 * @param {import("../../types").ResolvedRule} rule
 * @returns {RuleWithEntries}
 */
const withPhaseEntries = (rule) => ({
  ...rule,
  phases: rule.phases.map((entry) =>
    typeof entry === "string"
      ? {
          subPhaseId: entry,
          description: rule.description ?? "",
          yourTurnOnly: rule.yourTurnOnly,
          opponentOnly: rule.opponentOnly,
          fromRound: rule.fromRound,
        }
      : // a step-specific entry without its own text uses the rule's
        { ...entry, description: entry.description ?? rule.description ?? "" },
  ),
});

/**
 * The rules data the army was resolved with (core + its supplement version).
 * @param {import("../../types").Army} army
 */
const armyRuleset = (army) =>
  getRuleset(army.composition, army.supplementVersion);

/** @type {Partial<Record<import("../../types").TroopType, string[]>>} */
const TROOP_TYPE_RULES = {
  MCr: ["Large Target"],
  Be: ["Large Target", "Lumbering"],
};

/**
 * @param {string[]} unitRules
 * @param {import("../../types").Unit} unit
 */
function injectMountRules(unitRules, unit) {
  if (!unit.mount) return;
  const mount = unit.mount;
  for (const rule of mount.rules) {
    unitRules.push(rule);
  }
}

/**
 * @param {string[]} unitRules
 */
function injectTerrorFear(unitRules) {
  if (
    unitRules.some((r) => normaliseRuleName(r).toLowerCase() === "terror") &&
    !unitRules.some((r) => normaliseRuleName(r).toLowerCase() === "fear")
  ) {
    unitRules.push("Fear");
  }
}

/**
 * @param {string[]} unitRules
 * @param {import("../../types").Unit} unit
 */
function injectUnitTroopTypeRules(unitRules, unit) {
  const troopType = troopTypesOf(unit)[0];
  if (!troopType) return;
  const rules = TROOP_TYPE_RULES[troopType] || [];
  for (const rule of rules) {
    if (
      !unitRules.some(
        (r) => normaliseRuleName(r).toLowerCase() === rule.toLowerCase(),
      )
    ) {
      unitRules.push(rule);
    }
  }
}

/** @param {import("../../types").Unit} unit */
function buildUnitRules(unit) {
  // Resolved rule objects from the unit (already supplement-version-aware)
  /** @type {Map<string, import("../../types").ResolvedRule>} */
  const resolvedRules = new Map();
  for (const rule of unit.specialRules || []) {
    if (rule.id && rule.phases) {
      resolvedRules.set(
        normaliseRuleName(rule.displayName).toLowerCase(),
        rule,
      );
    }
  }

  const unitRules = [];

  for (const rule of unit.specialRules || []) {
    if (rule.displayName) unitRules.push(rule.displayName);
  }

  if (Array.isArray(unit.weapons)) {
    for (const weapon of unit.weapons) {
      if (weapon.name) {
        unitRules.push(weapon.name);
      }
    }
  }

  /** @type {string[]} */
  const shootingRules = [];
  for (const weapon of unit.shootingWeapons ?? []) {
    if (weapon.name) shootingRules.push(weapon.name);
    shootingRules.push(...(weapon.rules ?? []));
  }
  // a rule only its shooting weapons have is their shots', not its melee
  // attacks' (a Drakegun's Flaming Attacks)
  const key = (/** @type {string} */ r) => normaliseRuleName(r).toLowerCase();
  const other = [...unitRules, ...(unit.mount?.rules ?? [])].map(key);
  const shootingOnly = new Set(
    shootingRules.map(key).filter((r) => !other.includes(r)),
  );
  unitRules.push(...shootingRules);

  injectUnitTroopTypeRules(unitRules, unit);
  injectMountRules(unitRules, unit);
  injectTerrorFear(unitRules);
  return { unitRules, resolvedRules, shootingOnly };
}

/** The steps of the Combat phase, where shots don't count */
const COMBAT_STEPS = new Set(["choose-fight"]);

/**
 * Find the rule entries for a rule name. The unit's own resolved rule wins —
 * it was resolved with the army's supplement version, and a passive one has
 * no reminders. Names the unit didn't resolve (weapons, weapon rules, troop
 * types, mount rules) are looked up in the army's ruleset, so a standard army
 * never picks up a supplement's version of a rule.
 * @param {string} normName
 * @param {Map<string, import("../../types").ResolvedRule>} resolvedRules
 * @param {ReturnType<typeof getRuleset>} ruleset
 */
function findRulesForName(normName, resolvedRules, ruleset) {
  const key = normName.toLowerCase();
  const rule = resolvedRules.get(key) ?? ruleset.ruleIndex.get(key);
  return rule?.phases?.length ? [withPhaseEntries(rule)] : [];
}

/**
 * Every step entry of every special rule in the army, with the unit that
 * has it: `{ unit, rule, phase }`, where `phase` is a `{ subPhaseId,
 * description, … }` entry. The screens below filter this one walk.
 * @param {import("../../types").Army} army
 */
function* ruleEntries(army) {
  const ruleset = armyRuleset(army);
  for (const unit of army.units) {
    const { unitRules, resolvedRules, shootingOnly } = buildUnitRules(unit);
    for (const ruleName of unitRules) {
      const normName = normaliseRuleName(ruleName);
      const shotsOnly = shootingOnly.has(normName.toLowerCase());
      for (const rule of findRulesForName(normName, resolvedRules, ruleset))
        for (const phase of rule.phases)
          if (!(shotsOnly && COMBAT_STEPS.has(phase.subPhaseId)))
            yield { unit, rule, phase };
    }
  }
}

/**
 * Whether one of your steps has special rules this round
 * @param {import("../../types").Army} army
 * @param {string} stepId
 * @param {number} round
 * @returns {boolean}
 */
export function hasRulesAt(army, stepId, round) {
  for (const { phase } of ruleEntries(army))
    if (
      phase.subPhaseId === stepId &&
      !(phase.fromRound && round < phase.fromRound) &&
      !phase.opponentOnly
    )
      return true;
  return false;
}

/**
 * Your turn's steps with a Magic panel (Choose & Fight: the combat cards)
 * @type {import("../../types").SubPhaseId[]}
 */
export const MAGIC_STEPS = ["conjuration", "shoot", "remaining-moves"];

/**
 * Whether a rule is shown in the Magic panel (or on the combat cards) at
 * this step, rather than with the other special rules
 * @param {import("../../types").ResolvedRule} rule
 * @param {string} stepId
 */
export function inMagicPanel(rule, stepId) {
  if (!rule.magic) return false;
  if (/** @type {string[]} */ (MAGIC_STEPS).includes(stepId)) return true;
  // casters' own rules go on the combat cards, under their spells
  return stepId === "choose-fight" && rule.magic === true;
}

/**
 * Your rule entries at a step of your turn (skipped steps, rounds and the
 * opponent's-turn-only ones left out)
 * @param {import("../../types").Army} army
 * @param {string} stepId
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function yourRulesAt(army, stepId, game = currentGame()) {
  const round = game.round;
  return [...ruleEntries(army)].filter(
    ({ unit, phase }) =>
      phase.subPhaseId === stepId &&
      !(phase.fromRound && round < phase.fromRound) &&
      !phase.opponentOnly &&
      !(phase.shootersOnly && !canShoot(unit)) &&
      !(phase.whileCompanions && !companionsLeft(unit, game)) &&
      !(phase.unlessRecorded && recordedOn(unit, phase.unlessRecorded, game)),
  );
}

/**
 * Whether a Start of Turn roll is recorded on the unit (and still in effect)
 * @param {import("../../types").Unit} unit
 * @param {string} name
 * @param {import("../../state.js").GameState} game
 */
const recordedOn = (unit, name, game) =>
  activeEffects(game).some((e) => e.ownerId === unit.id && e.name === name);

/**
 * Magic rules at a step of your turn, with the units that have them
 * @param {import("../../types").Army} army
 * @param {string} stepId
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 * @returns {{ unit: import("../../types").Unit, rule: RuleWithEntries, description: string }[]}
 */
export function magicRulesAt(army, stepId, game = currentGame()) {
  return yourRulesAt(army, stepId, game)
    .filter(({ rule }) => rule.magic)
    .map(({ unit, rule, phase }) => ({
      unit,
      rule,
      description: phase.description,
    }));
}

/**
 * Your rule entries in a whole phase of the opponent's turn, step by step
 * @param {import("../../types").Army} army
 * @param {{ subPhases: { id: string }[] }} phase
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 */
export function opponentRulesIn(army, phase, game = currentGame()) {
  const round = game.round;
  const all = [...ruleEntries(army)].filter(
    ({ unit, phase: p }) =>
      !(p.fromRound && round < p.fromRound) &&
      !p.yourTurnOnly &&
      !(p.shootersOnly && !canShoot(unit)) &&
      !(p.whileCompanions && !companionsLeft(unit, game)),
  );
  return phase.subPhases.flatMap((sub) =>
    all.filter(({ phase: p }) => p.subPhaseId === sub.id),
  );
}
