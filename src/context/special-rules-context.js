import { panel } from "./panel.js";
import { renderMiscastTable } from "./miscast.js";
import { subPhaseIdsFor } from "../phases.js";
import { getRound } from "../state.js";
import { normaliseRuleName } from "../helpers.js";
import { getRuleset } from "../parsers/resolve.js";

/**
 * A rule's text for a step, with the units that have it.
 * @typedef {{ ruleName: string, description: string, table: any, units: string[] }} RuleGroup
 */

/** A rule with every phase as a { subPhaseId, description, … } entry. */
const withPhaseEntries = (rule) => ({
  ...rule,
  phases: rule.phases.map((entry) =>
    typeof entry === "string"
      ? {
          subPhaseId: entry,
          description: rule.description,
          yourTurnOnly: rule.yourTurnOnly,
          opponentOnly: rule.opponentOnly,
          fromRound: rule.fromRound,
        }
      : // a step-specific entry without its own text uses the rule's
        { description: rule.description, ...entry },
  ),
});

/** The rules data the army was resolved with (core + its supplement version). */
const armyRuleset = (army) =>
  getRuleset(army.composition, army.supplementVersion);

const TROOP_TYPE_RULES = {
  MCr: ["Large Target"],
  Be: ["Large Target", "Lumbering"],
};

/**
 * @param {string[]} unitRules
 * @param {import("../types").Unit} unit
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
 * @param {import("../types").Unit} unit
 */
function injectUnitTroopTypeRules(unitRules, unit) {
  const troopType = unit.stats?.[0]?.troopType?.[0];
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

/** @param {import("../types").Unit} unit */
function buildUnitRules(unit) {
  // Resolved rule objects from the unit (already supplement-version-aware)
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

  if (Array.isArray(unit.shootingWeapons)) {
    for (const weapon of unit.shootingWeapons) {
      if (weapon.name) {
        unitRules.push(weapon.name);
      }
      if (weapon.rules?.length) {
        unitRules.push(...weapon.rules);
      }
    }
  }

  injectUnitTroopTypeRules(unitRules, unit);
  injectMountRules(unitRules, unit);
  injectTerrorFear(unitRules);
  return { unitRules, resolvedRules };
}

/**
 * A panel of rules, each with the units that have it
 * @param {Record<string, RuleGroup>} grouped
 * @param {string} title
 * @param {{ colour?: "rules" | "magic", extra?: string }} [opts] - extra:
 *   more content under the rules (the Magic panel's Miscast table)
 * @returns {string}
 */
function renderRulesBlock(
  grouped,
  title,
  { colour = "rules", extra = "" } = {},
) {
  const entries = Object.values(grouped);
  if (entries.length === 0 && !extra) return "";
  return panel(
    colour,
    title,
    `
      <div class="space-y-2">
        ${entries
          .map(
            (g) => `
  <div class="p-2 rounded bg-wh-card text-sm">
    <span class="text-xs bg-wh-accent/20 text-wh-accent px-1.5 py-0.5 rounded">${g.ruleName}</span>
    <p class="text-wh-muted text-xs mt-1">${g.description}</p>
    ${
      g.table
        ? `
      <table class="w-full text-xs mt-2 border border-wh-border">
      <thead>
        <tr class="text-left text-wh">
          ${Object.keys(g.table[0] || {})
            .map((key) => `<th class="p-2 border border-wh-border">${key}</th>`)
            .join("")}
        </tr>
      </thead>
      <tbody>
        ${g.table
          .map(
            (row) => `
            <tr>
              ${Object.values(row)
                .map(
                  (val) =>
                    `<td class="p-2 text-wh-muted align-top border border-wh-border">${val}</td>`,
                )
                .join("")}
            </tr>
          `,
          )
          .join("")}
      </tbody>
    </table>
  `
        : ""
    }
    <p class="text-wh-text text-xs mt-1">${g.units.join(", ")}</p>
  </div>
`,
          )
          .join("")}
      </div>
      ${extra}
  `,
  );
}

/**
 * Find the rule entries for a rule name. The unit's own resolved rule wins —
 * it was resolved with the army's supplement version, and a passive one has
 * no reminders. Names the unit didn't resolve (weapons, weapon rules, troop
 * types, mount rules) are looked up in the army's ruleset, so a standard army
 * never picks up a supplement's version of a rule.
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
 * @param {import("../types").Army} army
 */
function* ruleEntries(army) {
  const ruleset = armyRuleset(army);
  for (const unit of army.units) {
    const { unitRules, resolvedRules } = buildUnitRules(unit);
    for (const ruleName of unitRules) {
      const normName = normaliseRuleName(ruleName);
      for (const rule of findRulesForName(normName, resolvedRules, ruleset))
        for (const phase of rule.phases) yield { unit, rule, phase };
    }
  }
}

/**
 * Entries grouped by rule and text, listing the units that have each
 * @param {Iterable<{ unit: import("../types").Unit, rule: import("../types").SpecialRule, phase: import("../types").RulePhase }>} entries
 * @returns {Record<string, RuleGroup>}
 */
function groupByRule(entries) {
  /** @type {Record<string, RuleGroup>} */
  const grouped = {};
  for (const { unit, rule, phase } of entries) {
    const key = `${rule.displayName}||${phase.description}`;
    grouped[key] ??= {
      ruleName: rule.displayName,
      description: phase.description,
      table: phase.table ?? null,
      units: [],
    };
    if (!grouped[key].units.includes(unit.name))
      grouped[key].units.push(unit.name);
  }
  return grouped;
}

/**
 * Whether a step would show any special rules (steps with none are skipped)
 * @param {import("../types").Army} army
 * @param {string} subPhaseId
 * @returns {boolean}
 */
export function hasSpecialRulesForSubPhase(army, subPhaseId) {
  const ids = subPhaseIdsFor(subPhaseId);
  for (const { phase } of ruleEntries(army))
    if (ids.includes(phase.subPhaseId)) return true;
  return false;
}

/**
 * Whether your Start of Turn step has special rules this round
 * @param {import("../types").Army} army
 * @param {number} round
 * @returns {boolean}
 */
export function hasStartOfTurnRules(army, round) {
  for (const { phase } of ruleEntries(army))
    if (
      phase.subPhaseId === "start-of-turn" &&
      !(phase.fromRound && round < phase.fromRound) &&
      !phase.opponentOnly
    )
      return true;
  return false;
}

/**
 * Special rules for one of your steps
 * @param {import("../types").Army} army
 * @param {{ id: string }} subPhase
 * @returns {string}
 */
export function renderSpecialRulesContext(army, subPhase) {
  const entries = yourRulesAt(army, subPhase.id).filter(
    ({ rule }) => !inMagicPanel(rule, subPhase.id),
  );
  return renderRulesBlock(groupByRule(entries), "Special Rules This Step");
}

/**
 * Your turn's steps with a Magic panel (Choose & Fight: the combat cards)
 * @type {import("../types").SubPhaseId[]}
 */
export const MAGIC_STEPS = ["conjuration", "shoot", "remaining-moves"];

/**
 * Whether a rule is shown in the Magic panel (or on the combat cards) at
 * this step, rather than with the other special rules
 * @param {import("../types").SpecialRule} rule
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
 * @param {import("../types").Army} army
 * @param {string} stepId
 */
export function yourRulesAt(army, stepId) {
  const round = getRound();
  const ids = subPhaseIdsFor(/** @type {any} */ (stepId)).filter(
    (id) => !(army.skipPhases || []).includes(id),
  );
  return [...ruleEntries(army)].filter(
    ({ phase }) =>
      ids.includes(phase.subPhaseId) &&
      !(phase.fromRound && round < phase.fromRound) &&
      !phase.opponentOnly,
  );
}

/**
 * Magic rules at a step of your turn, with the units that have them
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @returns {{ unit: import("../types").Unit, rule: import("../types").SpecialRule, description: string }[]}
 */
export function magicRulesAt(army, stepId) {
  return yourRulesAt(army, stepId)
    .filter(({ rule }) => rule.magic)
    .map(({ unit, rule, phase }) => ({
      unit,
      rule,
      description: phase.description,
    }));
}

/**
 * Your rule entries in a whole phase of the opponent's turn, step by step
 * @param {import("../types").Army} army
 * @param {{ subPhases: { id: string }[] }} phase
 */
export function opponentRulesIn(army, phase) {
  const round = getRound();
  const all = [...ruleEntries(army)].filter(
    ({ phase: p }) => !(p.fromRound && round < p.fromRound) && !p.yourTurnOnly,
  );
  return phase.subPhases.flatMap((sub) => {
    const ids = subPhaseIdsFor(/** @type {any} */ (sub.id));
    return all.filter(({ phase: p }) => ids.includes(p.subPhaseId));
  });
}

/**
 * Special rules for a whole phase of the opponent's turn, step by step
 * @param {import("../types").Army} army
 * @param {{ subPhases: { id: string }[] }} phase
 * @returns {string}
 */
export function renderSpecialRulesForPhase(army, phase) {
  const inStepOrder = opponentRulesIn(army, phase);
  // rules about spells, dispelling and miscasts are in the Magic panel
  return renderRulesBlock(
    groupByRule(inStepOrder.filter(({ rule }) => !rule.magic)),
    "Special Rules This Phase",
  );
}

/**
 * The opponent's turn: a Magic panel for the phase, with the army's rules
 * about spells, dispelling and miscasts, and the Miscast table folded away.
 * Nothing for an army with no Wizards and no such rules.
 * @param {import("../types").Army} army
 * @param {{ subPhases: { id: string }[] }} phase
 * @param {boolean} hasWizards
 * @returns {string}
 */
export function renderMagicForPhase(army, phase, hasWizards) {
  const round = getRound();
  const ids = phase.subPhases.flatMap((sub) => subPhaseIdsFor(sub.id));
  const magic = [...ruleEntries(army)].filter(
    ({ rule, phase: p }) =>
      rule.magic &&
      !(p.fromRound && round < p.fromRound) &&
      !p.yourTurnOnly &&
      ids.includes(p.subPhaseId),
  );
  if (magic.length === 0 && !hasWizards) return "";
  return renderRulesBlock(groupByRule(magic), "Magic", {
    colour: "magic",
    extra: renderMiscastTable(),
  });
}
