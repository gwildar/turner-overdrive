/**
 * A spell's Cast control: tapped, it records the spell's effect on its target
 */
import {
  spellMoves,
  spellOnUnit,
  spellPicksUnit,
} from "../../data/spell-effects.js";

import { plainLabel } from "../../utils/unit-name.js";

import { activeEffects } from "../../core/rules/effects.js";
import { currentGame } from "../../state.js";

/**
 * A spell's control on your casting step: cast on itself, or on a unit
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} caster
 * @param {{ name: string, effect?: string | null, range?: string | null }} spell
 * @param {"turn" | "next-start" | "next-start-end" | "dispelled"} until
 * @returns {import("../../widgets/types").Control}
 */
export function spellCastControl(army, caster, spell, until) {
  const effects = activeEffects(currentGame());
  const current = effects.find(
    (e) =>
      e.source === "spell" && e.ownerId === caster.id && e.name === spell.name,
  );
  const base = {
    source: "spell",
    ownerId: caster.id,
    name: spell.name,
    effect: shortEffect(spell.effect ?? ""),
    until,
    ...(spellMoves(spell.name) ? { moves: true } : {}),
    ...(spellOnUnit(spell.name) ? { wholeUnit: true } : {}),
  };
  // on the caster and their unit
  const oneOrAll = spellPicksUnit(spell.name);
  const onSelf = /^self$/i.test(spell.range ?? "") && !oneOrAll;
  const on = Boolean(current);
  const face = on ? "Cast ✓" : "Cast?";
  if (onSelf)
    return {
      label: face,
      data: { effectToggle: JSON.stringify({ ...base, unitId: caster.id }) },
      pressed: on,
      look: "on",
    };
  return {
    label: `${spell.name}: cast on`,
    face,
    pressed: on,
    look: "on",
    data: { effectTarget: JSON.stringify(base) },
    options: [
      { value: "", label: "Not cast" },
      ...(oneOrAll
        ? [
            {
              value: "all",
              label: "All in Command range (10+)",
              selected: Boolean(current?.all),
            },
          ]
        : []),
      ...army.units.map((u) => ({
        value: u.id,
        label: plainLabel(u),
        selected: !current?.all && current?.unitId === u.id,
      })),
    ],
  };
}

/**
 * A spell's effect without its duration ("Until your next Start of Turn: …")
 * @param {string} text
 */
function shortEffect(text) {
  return text
    .replace(/^\s*(\w+ only\.\s*)?remains in play\.\s*/i, "")
    .replace(/^\s*until (the end of )?your next start of turn:\s*/i, "")
    .replace(/^\s*(end of|this) turn:\s*/i, "")
    .trim();
}
