/**
 * The Magic panel on your casting steps (Conjuration, Shoot, Remaining
 * Moves): for each unit that can cast now, its spells (a Wizard's chosen
 * spells, bound spells from items and rules), then its own casting rules
 * and arcane items; rules that affect Wizards around them; and the
 * Miscast table, folded away.
 */
import { panel } from "./panel.js";
import { renderMiscastTable } from "./miscast.js";
import { magicRulesAt } from "./special-rules-context.js";
import {
  castableSpells,
  castingExtrasOf,
  renderSpellLines,
} from "./combat-spells.js";
import { findRule } from "../data/special-rules.js";
import { getSpellTypeLabel } from "../data/spells.js";
import { chipsHtml, markShown } from "./chips.js";
import { joinedCharacters } from "../utils/characters.js";
import { unitLabel } from "../utils/unit-name.js";
import { getCasters } from "../army.js";
import { roleIcons } from "../utils/roles.js";
import { spellCastControl } from "./effects.js";
import { spellDuration } from "../data/buffs.js";
import { wizardryLine } from "../utils/wizardry.js";
import { defenceBadges } from "../utils/defence.js";

/**
 * A rule that grants a spell to choose or roll for (Jade Sentinel…), at
 * this step: shown as text, as the unit's spell
 * @param {import("../types").Unit} unit
 */
const grantsSpell = (unit) =>
  (unit.specialRules || []).some(
    (r) => r?.grantsSpell || (r?.id && findRule(r.id)?.grantsSpell),
  );

/** Every spell type: whether the unit has any spells at all */
const ALL_TYPES = /** @type {import("../types").SpellType[]} */ ([
  "enchantment",
  "hex",
  "magic-missile",
  "magical-vortex",
  "conveyance",
  "assailment",
]);

/**
 * Rules that affect Wizards around them at this step (Witch Bane…): each
 * rule's text and the units that have it
 * @param {import("../types").Army} army
 * @param {string} stepId
 */
function aurasAt(army, stepId) {
  /** @type {Map<string, { text: string, units: string[] }>} */
  const around = new Map();
  for (const { unit, rule, description } of magicRulesAt(army, stepId)) {
    if (rule.magic !== "aura") continue;
    let aura = around.get(rule.displayName);
    if (!aura)
      around.set(rule.displayName, (aura = { text: description, units: [] }));
    const { units } = aura;
    if (!units.includes(unit.name)) units.push(unit.name);
  }
  return around;
}

/**
 * A caster's block: name and wizardry, then its spells (an enchantment
 * that lasts has a control to record it, and on whom)
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {{ unit: import("../types").Unit, spells: any[], extras: any[] }} block
 */
function renderCasterBlock(army, stepId, { unit, spells, extras }) {
  const none =
    spells.length > 0
      ? ""
      : `<p class="text-[11px] text-wh-muted">${castableSpells(unit, ALL_TYPES).length ? "No Enchantment or Hex spells to cast now." : `No spells chosen. <a href="/spell-selection" class="text-wh-accent hover:underline">Choose spells</a>`}</p>`;
  /** @param {import("../types").CombatSpell} s */
  const control = (s) => {
    const until =
      s.type === "enchantment" ? spellDuration(s.effect ?? "") : null;
    return until ? spellCastControl(army, unit, s, until) : "";
  };
  return `
          <div class="p-2 rounded bg-wh-card space-y-0.5">
            <div class="flex flex-wrap items-baseline justify-between gap-x-2">
              <span class="font-semibold text-wh-text text-sm">${unit.name}</span>
              ${wizardryLine(unit, { both: stepId === "conjuration" })}
            </div>
            ${none}
            ${renderSpellLines(spells, extras, { control })}
          </div>`;
}

/**
 * "Also affecting casting": the auras, with who has them
 * @param {ReturnType<typeof aurasAt>} around
 */
function renderAuras(around) {
  if (!around.size) return "";
  return `<div class="p-2 rounded bg-wh-card">
          <div class="text-xs uppercase tracking-wide text-wh-muted mb-1">Also affecting casting</div>
          ${[...around.entries()]
            .map(
              ([name, { text, units }]) =>
                `<p class="text-[11px] leading-snug"><span class="text-wh-accent">${name}:</span> <span class="text-wh-muted">${text}</span> <span class="text-wh-text">(${units.join(", ")})</span></p>`,
            )
            .join("")}
        </div>`;
}

/**
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {import("../types").SpellType[]} types - the spells cast at this step
 * @returns {string}
 */
export function renderMagicPanel(army, stepId, types) {
  const blocks = army.units
    .map((unit) => ({
      unit,
      spells: castableSpells(unit, types),
      extras: castingExtrasOf(unit, stepId),
    }))
    // casting rules and items only matter to a unit that can cast now
    .filter(
      ({ unit, spells, extras }) =>
        spells.length > 0 ||
        (grantsSpell(unit) && extras.some((e) => findRule(e.name))) ||
        // Conjuration: every Wizard, who may dispel their Remains in Play
        // spells even with nothing to cast
        (stepId === "conjuration" && unit.isCaster && unit.wizardLevel),
    );
  const around = aurasAt(army, stepId);
  if (blocks.length === 0 && around.size === 0) return "";

  const title =
    types.length === 1 ? `Magic · ${getSpellTypeLabel(types[0])}` : "Magic";
  return panel(
    "magic",
    title,
    `
      <div class="space-y-2">
        ${blocks.map((block) => renderCasterBlock(army, stepId, block)).join("")}
        ${renderAuras(around)}
      </div>
      ${blocks.length ? renderMiscastTable() : ""}
  `,
  );
}

/**
 * Your opponent's turn: a Magic panel with your Wizards and every unit
 * with rules or items against their spells (Dispel Scroll, Oaken Stave,
 * Lodestones, Untutored Arcanist…), as chips, and the Miscast table folded
 * away. Those chips aren't repeated under the unit elsewhere.
 * @param {import("../types").Army} army
 * @param {Map<string, import("./chips.js").Chip[]>} info - opponentPhaseInfo
 * @param {{ showMR?: boolean }} [opts] - showMR: each unit's Magic
 *   Resistance (when no Your Units rows show it)
 * @returns {string}
 */
export function renderOpponentMagicPanel(army, info, { showMR = true } = {}) {
  const { joinedTo } = joinedCharacters(army);
  /** @type {Map<string, string>} */
  const hostOf = new Map();
  for (const u of army.units) {
    hostOf.set(u.id, hostOf.get(u.id) ?? u.id);
    for (const c of joinedTo(u.id)) hostOf.set(c.id, u.id);
  }
  const rows = army.units
    .map((unit) => {
      const host = hostOf.get(unit.id) ?? unit.id;
      const chips = (info.get(host) ?? []).filter(
        (c) => c.magic && c.units.includes(unit.name),
      );
      return { unit, host, chips };
    })
    .filter(
      ({ unit, chips }) =>
        unit.isCaster || chips.length > 0 || (showMR && unit.magicResistance),
    );
  if (rows.length === 0) return "";
  for (const { host, chips } of rows)
    for (const c of chips) markShown(host, c.key);
  return panel(
    "magic",
    "Magic",
    `
      <div class="space-y-1">
        ${rows
          .map(
            ({ unit, chips }) => `
          <div class="p-2 rounded bg-wh-card text-sm">
            <div class="flex justify-between items-center gap-2">
              <span class="text-wh-text font-semibold">${unitLabel(unit)}${roleIcons(unit)}</span>
              <span class="flex items-center gap-2 shrink-0">
                ${showMR ? defenceBadges({ mr: unit.magicResistance }) : ""}
              </span>
            </div>
            ${wizardryLine(unit, { dispel: true }) ? `<div>${wizardryLine(unit, { dispel: true })}</div>` : ""}
            ${chipsHtml(chips)}
          </div>`,
          )
          .join("")}
      </div>
      ${getCasters(army).length ? renderMiscastTable() : ""}
  `,
  );
}
