/**
 * The Magic panel on your casting steps (Conjuration, Shoot, Remaining
 * Moves): for each unit that can cast now, its spells (a Wizard's chosen
 * spells, bound spells from items and rules), then its own casting rules
 * and arcane items; rules that affect Wizards around them; and the
 * Miscast table, folded away.
 */
import { renderPanel } from "../widgets/render.js";
import { rowOf } from "./row-view.js";
import { renderMiscastTable } from "./miscast.js";
import { magicRulesAt } from "./special-rules-context.js";
import { castableSpells, castingExtrasOf } from "./combat-spells.js";
import { findRule } from "../data/special-rules.js";
import { getSpellTypeLabel } from "../data/spells.js";
import { markShown } from "./chips.js";
import { joinedCharacters } from "../utils/characters.js";
import { getCasters } from "../army.js";
import { spellCastControl } from "./effects.js";
import { spellDuration } from "../data/buffs.js";
import { wizardryText } from "../utils/wizardry.js";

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
 * A spell as an entry: its type's colour, range and casting value, its
 * effect, a Bound spell's item, and a control to record it
 * @param {import("../types").CombatSpell} s
 * @param {import("../types").Control | null} control
 * @returns {import("../types").Entry}
 */
function spellEntry(s, control) {
  /** @type {import("../types").Line[]} */
  const notes = s.bound
    ? [
        {
          text: `Bound \u00B7 ${s.bound.powerLevel != null ? `+${s.bound.powerLevel} to cast (Power Level)` : "+0 to cast"} \u00B7 ${s.bound.item}`,
          tint: "muted",
        },
        ...(s.bound.note
          ? [{ text: s.bound.note, tint: /** @type {const} */ ("muted") }]
          : []),
      ]
    : [];
  return {
    title: s.name,
    icon: "\u{1FA84}",
    spellType: s.type,
    ...(s.template ? { template: { size: s.template } } : {}),
    cells: [
      ...(s.range
        ? [{ text: s.range, tint: /** @type {const} */ ("muted") }]
        : []),
      { text: s.cv, tint: "accent" },
    ],
    ...(s.effect ? { detail: s.effect } : {}),
    ...(notes.length ? { notes } : {}),
    chips: [],
    controls: control ? [control] : [],
  };
}

/**
 * A caster's row: Level as a pill, what it gives as a line, then its
 * spells (an enchantment that lasts has a control to record it, and on
 * whom) and its casting rules and items
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {{ unit: import("../types").Unit, spells: import("../types").CombatSpell[], extras: { name: string, text: string }[] }} block
 * @returns {import("../types").RowView}
 */
function casterRow(army, stepId, { unit, spells, extras }) {
  const level = unit.wizardLevel;
  const bonus = wizardryText(unit, { both: stepId === "conjuration" });
  /** @param {import("../types").CombatSpell} s */
  const control = (s) => {
    const until =
      s.type === "enchantment" ? spellDuration(s.effect ?? "") : null;
    return until ? spellCastControl(army, unit, s, until) : null;
  };
  /** @type {import("../types").Line[]} */
  const lines = [
    ...(bonus ? [{ text: bonus, tint: /** @type {const} */ ("magic") }] : []),
    ...(spells.length
      ? []
      : [
          {
            text: castableSpells(unit, ALL_TYPES).length
              ? "No Enchantment or Hex spells to cast now."
              : `No spells chosen. <a href="/spell-selection" class="text-wh-accent hover:underline">Choose spells</a>`,
            tint: /** @type {const} */ ("muted"),
          },
        ]),
  ];
  const entries = [
    ...spells.map((s) => spellEntry(s, control(s))),
    ...extras.map((e) => ({
      title: e.name,
      icon: "\u2726",
      detail: e.text,
      chips: [],
      controls: [],
    })),
  ];
  return rowOf(unit, {
    chips: [],
    pills: level
      ? [
          {
            label: "Lvl",
            value: String(level),
            tint: /** @type {const} */ ("magic"),
          },
        ]
      : [],
    lines,
    bands: entries.length ? [{ kind: "entries", entries }] : [],
  });
}

/**
 * "Also affecting casting": the auras, with who has them
 * @param {ReturnType<typeof aurasAt>} around
 * @returns {import("../types").RowView[]}
 */
function aurasRows(around) {
  if (!around.size) return [];
  return [
    {
      unitId: "magic:auras",
      name: "Also affecting casting",
      icons: "",
      pills: [],
      lines: [],
      chips: [],
      bands: [
        {
          kind: "entries",
          entries: [...around.entries()].map(([name, { text, units }]) => ({
            title: name,
            detail: `${text} (${units.join(", ")})`,
            chips: [],
            controls: [],
          })),
        },
      ],
      joined: [],
    },
  ];
}

/**
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {import("../types").SpellType[]} types - the spells cast at this step
 * @returns {import("../types").PanelView | null}
 */
export function magicView(army, stepId, types) {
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
  if (blocks.length === 0 && around.size === 0) return null;
  return {
    colour: "magic",
    title:
      types.length === 1 ? `Magic · ${getSpellTypeLabel(types[0])}` : "Magic",
    rows: [
      ...blocks.map((block) => casterRow(army, stepId, block)),
      ...aurasRows(around),
    ],
    ...(blocks.length ? { after: renderMiscastTable() } : {}),
  };
}

/**
 * @param {import("../types").Army} army
 * @param {string} stepId
 * @param {import("../types").SpellType[]} types
 */
export const renderMagicPanel = (army, stepId, types) =>
  renderPanel(magicView(army, stepId, types));

/**
 * Your opponent's turn: a Magic panel with your Wizards and every unit
 * with rules or items against their spells (Dispel Scroll, Oaken Stave,
 * Lodestones, Untutored Arcanist…), as chips, and the Miscast table folded
 * away. Those chips aren't repeated under the unit elsewhere.
 * @param {import("../types").Army} army
 * @param {Map<string, import("../types").Chip[]>} info - opponentPhaseInfo
 * @param {{ showMR?: boolean }} [opts] - showMR: each unit's Magic
 *   Resistance (when no Your Units rows show it)
 * @returns {import("../types").PanelView | null}
 */
export function opponentMagicView(army, info, { showMR = true } = {}) {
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
  if (rows.length === 0) return null;
  for (const { host, chips } of rows)
    for (const c of chips) markShown(host, c.key);
  return {
    colour: "magic",
    title: "Magic",
    rows: rows.map(({ unit, chips }) => {
      const dispel = wizardryText(unit, { dispel: true });
      return rowOf(unit, {
        chips,
        pills: [
          ...(unit.wizardLevel
            ? [
                {
                  label: "Lvl",
                  value: String(unit.wizardLevel),
                  tint: /** @type {const} */ ("magic"),
                },
              ]
            : []),
          ...(showMR && unit.magicResistance
            ? [
                {
                  label: "MR",
                  value: String(unit.magicResistance),
                  tint: /** @type {const} */ ("magic"),
                  title: "Magic Resistance",
                },
              ]
            : []),
        ],
        lines: dispel ? [{ text: dispel, tint: "magic" }] : [],
      });
    }),
    ...(getCasters(army).length ? { after: renderMiscastTable() } : {}),
  };
}

/**
 * @param {import("../types").Army} army
 * @param {Map<string, import("../types").Chip[]>} info
 * @param {{ showMR?: boolean }} [opts]
 */
export const renderOpponentMagicPanel = (army, info, opts) =>
  renderPanel(opponentMagicView(army, info, opts));
