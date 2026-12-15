/**
 * Assailment spells on the combat cards: a Wizard's chosen spells and the
 * bound spells of items its bearer carries (Ring of Fury's Hammerhand),
 * shown under the model that casts them.
 */
import { LORES } from "../data/spells.js";
import { itemTypeEntry } from "../data/item-types.js";
import { getKnownSpells } from "./caster.js";
import { spellEffect } from "../data/spell-effects.js";
import { findRule } from "../data/special-rules.js";
import { blastTemplateButton } from "../tools/launchers.js";

/**
 * A spell by name, from any lore
 * @param {string} name
 */
function findSpell(name) {
  for (const lore of Object.values(LORES)) {
    const spell = lore.spells.find((s) => s.name === name);
    if (spell) return spell;
  }
  return null;
}

/**
 * A unit's rule as resolved at import (its army's supplement version), or
 * the core rule for a bare name
 * @param {any} r
 * @returns {import("../types").SpecialRule | null}
 */
function resolvedRule(r) {
  if (!r?.id) return null;
  return r.phases ? r : (findRule(r.id) ?? null);
}

/**
 * A bound spell as a castable spell, if it's one of the types wanted
 * @param {import("../types").BoundSpell} b
 * @param {string} source - the item or rule it comes from
 * @param {import("../types").SpellType[]} types
 * @returns {import("../types").CombatSpell[]}
 */
function boundSpellOf(b, source, types) {
  const spell = b.spell ? findSpell(b.spell) : null;
  const type = b.type ?? spell?.type;
  if (!type || !types.includes(type)) return [];
  return [
    {
      name: b.name ?? spell?.name ?? source,
      type,
      cv: b.cv ?? spell?.cv ?? "",
      range: b.range ?? spell?.range ?? null,
      template: spell?.template ?? null,
      effect: b.effect ?? spellEffect(spell?.name ?? ""),
      bound: {
        powerLevel: b.powerLevel ?? null,
        item: source,
        note: b.note ?? null,
      },
    },
  ];
}

/**
 * The spells a model can cast, of the given types: a Wizard's chosen
 * spells, and bound spells from its items and special rules
 * @param {import("../types").Unit} model
 * @param {import("../types").SpellType[]} types
 * @returns {import("../types").CombatSpell[]}
 */
export function castableSpells(model, types) {
  const known = model.isCaster
    ? getKnownSpells(model)
        .filter((s) => types.includes(s.type))
        .map((s) => ({
          name: s.name,
          type: s.type,
          cv: s.cv,
          range: s.range ?? null,
          template: s.template ?? null,
          effect: spellEffect(s.name),
          bound: /** @type {import("../types").CombatSpell["bound"]} */ (null),
        }))
    : [];
  const fromItems = (model.magicItems || []).flatMap((item) =>
    item?.boundSpell ? boundSpellOf(item.boundSpell, item.name, types) : [],
  );
  const fromRules = (model.specialRules || []).flatMap((r) => {
    const rule = resolvedRule(r);
    if (!rule) return [];
    return (rule.boundSpells || []).flatMap((b) =>
      boundSpellOf(b, rule.displayName, types),
    );
  });
  return [...known, ...fromItems, ...fromRules];
}

/**
 * A model's spells for the Combat phase (assailment)
 * @param {import("../types").Unit} model
 * @returns {import("../types").CombatSpell[]}
 */
export function combatSpellsOf(model) {
  return castableSpells(model, ["assailment"]);
}

/**
 * A caster's own rules about casting at a step (Hekarti's Blessing, Mob
 * Rule…), and the arcane items it carries: what to list with its spells
 * @param {import("../types").Unit} model
 * @param {string} stepId
 * @returns {{ name: string, text: string }[]}
 */
export function castingExtrasOf(model, stepId) {
  const rules = (model.specialRules || []).flatMap((r) => {
    const rule = resolvedRule(r);
    if (rule?.magic !== true || rule.boundSpells) return [];
    const entry = (rule.phases || [])
      .map((p) =>
        typeof p === "string"
          ? /** @type {import("../types").RulePhase} */ ({ subPhaseId: p })
          : p,
      )
      .find((p) => p.subPhaseId === stepId && !p.opponentOnly);
    if (!entry) return [];
    return [
      {
        name: rule.displayName,
        text: entry.description ?? rule.description ?? "",
      },
    ];
  });
  const items = (model.magicItems || [])
    // list-building items (Lore Familiar) are passive: not listed
    .filter(
      (i) =>
        Boolean(itemTypeEntry(i?.type)?.withSpells) &&
        !i.boundSpell &&
        // dispel items help on your opponent's turn, not your casting
        !i.opponentOnly &&
        !(i.phases || []).every((p) => p === "passive"),
    )
    .map((i) => ({ name: i.name, text: i.effect ?? "" }));
  return [...rules, ...items];
}

/**
 * Spells, then casting rules and arcane items, as lines
 * @param {import("../types").CombatSpell[]} spells
 * @param {{ name: string, text: string }[]} [extras]
 * @returns {string}
 * @param {{ control?: (spell: any) => string }} [opts] - control: a
 *   control beside each spell (recording a lasting enchantment as cast)
 */
export function renderSpellLines(
  spells,
  extras = [],
  { control = () => "" } = {},
) {
  const spellLines = spells.map((s) => {
    const bound = s.bound
      ? `<span class="text-wh-muted text-[10px]">Bound \u00B7 ${s.bound.powerLevel != null ? `+${s.bound.powerLevel} to cast (Power Level)` : "+0 to cast"} \u00B7 ${s.bound.item}</span>`
      : "";
    // each spell a little apart from the one above
    return `
      <div class="mt-1.5 first:mt-0">
        <div class="flex justify-between items-center gap-2 text-xs">
          <span class="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span class="spell-type-${s.type}"><span aria-hidden="true">\u{1FA84}</span> ${s.name}</span>
            ${s.template ? blastTemplateButton({ size: s.template }) : ""}
            ${bound}
          </span>
          <span class="flex gap-2 shrink-0 items-center">
            ${control(s)}
            ${s.range ? `<span class="text-wh-muted font-mono">${s.range}</span>` : ""}
            <span class="text-wh-accent font-mono">${s.cv}</span>
          </span>
        </div>
        ${s.effect ? `<p class="text-[11px] text-wh-muted leading-snug">${s.effect}</p>` : ""}
        ${s.bound?.note ? `<p class="text-[11px] text-wh-muted/80 leading-snug italic">${s.bound.note}</p>` : ""}
      </div>`;
  });
  const extraLines = extras.map(
    (e) => `
        <p class="text-[11px] leading-snug"><span class="text-wh-accent">\u2726 ${e.name}:</span> <span class="text-wh-muted">${e.text}</span></p>`,
  );
  return [...spellLines, ...extraLines].join("");
}

/**
 * A spell as an entry: its type's colour, range and casting value, its
 * effect, a Bound spell's item, and a control to record it
 * @param {import("../types").CombatSpell} s
 * @param {import("../types").Control | null} control
 * @returns {import("../types").Entry}
 */
export function spellEntry(s, control) {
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
