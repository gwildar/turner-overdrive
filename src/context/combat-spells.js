/**
 * Assailment spells on the combat cards: a Wizard's chosen spells and the
 * bound spells of items its bearer carries (Ring of Fury's Hammerhand),
 * shown under the model that casts them.
 */
import { LORES } from "../data/spells.js";
import { getKnownSpells } from "./caster.js";
import { spellEffect } from "../data/spell-effects.js";

/** A spell by name, from any lore */
function findSpell(name) {
  for (const lore of Object.values(LORES)) {
    const spell = lore.spells.find((s) => s.name === name);
    if (spell) return spell;
  }
  return null;
}

/**
 * A model's spells for the Combat phase
 * @param {import("../types").Unit} model
 * @returns {import("../types").CombatSpell[]}
 */
export function combatSpellsOf(model) {
  const known = model.isCaster
    ? getKnownSpells(model)
        .filter((s) => s.type === "assailment")
        .map((s) => ({
          name: s.name,
          type: s.type,
          cv: s.cv,
          range: s.range ?? null,
          template: s.template ?? null,
          effect: spellEffect(s.name),
          bound: null,
        }))
    : [];
  const bound = (model.magicItems || []).flatMap((item) => {
    const b = item?.boundSpell;
    if (!b) return [];
    const spell = b.spell ? findSpell(b.spell) : null;
    const type = b.type ?? spell?.type;
    if (type !== "assailment") return [];
    return [
      {
        name: b.name ?? spell?.name ?? item.name,
        type,
        cv: b.cv ?? spell?.cv ?? "",
        range: b.range ?? spell?.range ?? null,
        template: spell?.template ?? null,
        effect: b.effect ?? spellEffect(spell?.name ?? ""),
        bound: { powerLevel: b.powerLevel, item: item.name },
      },
    ];
  });
  return [...known, ...bound];
}
