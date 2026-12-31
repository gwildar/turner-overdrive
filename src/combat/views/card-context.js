/**
 * What the unit panels share: the context built once per render (Ld aids,
 * units, effects in play, roles), the tags and aid lines it gives a name,
 * and the Ld pill
 */
import { currentGame } from "../../state.js";
import { rulesOf } from "../../core/rules/characters.js";
import { registerChip } from "../../widgets/chip.js";
import { ruleIcon } from "../../core/views/rule-icon.js";
import { findRule } from "../../data/special-rules.js";
import { plainLabel } from "../../utils/unit-name.js";
import { buildLeadershipAids } from "../rules/leadership-data.js";
import { roleTags } from "../../utils/roles.js";
import { effectsInPlay } from "../../core/rules/effects.js";

/**
 * Wounds left of max: "3/5"
 * @param {number} left
 * @param {number} max
 */
export const woundsFraction = (left, max) =>
  `<span class="text-wh-red">${left}</span><span class="text-wh-muted">/${max}</span>`;

/** A knight's great helm, for the vows (no emoji fits) */
const HELM = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" class="inline-block align-[-2px]"><path fill="currentColor" d="M3 6.5C3 3.5 5.2 1.5 8 1.5s5 2 5 5V14a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 3 14V6.5Zm1.5 1.5v1.2h7V8h-7Zm3 2.4V13h1v-2.6h-1Z"/></svg>`;

/**
 * The helm after a vow-bearer's name: opens their vow
 * @param {CardContext} ctx
 * @param {import("../../types").Unit} unit
 */
function vowIcon(ctx, unit) {
  if (!ctx.aids.vow.ids.has(unit.id)) return "";
  // the vow it keeps: a Grail Vow, not the Knight's Vow it replaces
  const vows = findRule("peasantry", unit.rulesVersion)?.ldFromRules ?? [];
  const name = rulesOf(unit).find(
    (r) => r.id && vows.includes(r.id),
  )?.displayName;
  if (!name) return "";
  return `<span class="ml-1 text-wh-accent">${ruleIcon(name, HELM, `${name}: peasants within 6" may use this model's Ld`, { owner: plainLabel(unit), version: unit.rulesVersion })}</span>`;
}

/**
 * GENERAL / BSB tags for a name
 * @param {CardContext} ctx
 * @param {string} id
 */
export function roleTagsFor(ctx, id) {
  if (!id) return "";
  const unit = ctx.units.get(id);
  const { roles } = ctx;
  return (
    roleTags({
      isGeneral: id === roles.general,
      isBSB: id === roles.bsb,
      isCaster: roles.wizards.has(id),
    }) + (unit ? vowIcon(ctx, unit) : "")
  );
}

/**
 * A unit's role icons, and the aids it lends (the General's, the BSB's, a
 * vow, a Troll's) as chips
 * @param {CardContext} ctx
 * @param {import("../../types").Unit | undefined} unit
 * @returns {{ icons: string, others: string, chips: { chip: import("../../widgets/types").Chip, icon: string, colour: string, role: boolean }[] }}
 *   icons: every role icon (for a row, whose chips carry none); others:
 *   the icons no aid chip stands for
 */
export function nameParts(ctx, unit) {
  if (!unit) return { icons: "", others: "", chips: [] };
  const { aids } = ctx;
  const { general, bsb } = aids;
  const isGeneral = general?.id === unit.id;
  const isBSB = bsb?.id === unit.id;
  const vowChip = aids.vow.lenders.get(unit.id);
  /** @type {{ chip: import("../../widgets/types").Chip, icon: string, colour: string, role: boolean }[]} */
  const chips = [];
  if (isGeneral)
    chips.push({
      chip: general.chip,
      icon: "\u{1F451}",
      colour: "text-wh-accent",
      role: true,
    });
  if (isBSB)
    chips.push({
      chip: bsb.chip,
      icon: "\u{1F6A9}",
      colour: "text-wh-red",
      role: true,
    });
  if (vowChip)
    chips.push({
      chip: vowChip,
      icon: HELM,
      colour: "text-wh-accent",
      role: false,
    });
  if (aids.troll?.id === unit.id)
    chips.push({
      chip: aids.troll.chip,
      icon: "\u{1F9CC}",
      colour: "text-wh-text",
      role: false,
    });
  const others =
    roleTags({
      ...unit,
      isGeneral: unit.isGeneral && !isGeneral,
      isBSB: unit.isBSB && !isBSB,
    }) + (vowChip ? "" : vowIcon(ctx, unit));
  return {
    // a vow's helm and the Troll aid's 🧌 mark their lenders, as 👑 and
    // 🚩 do theirs
    icons:
      roleTags(unit) +
      (vowChip
        ? ` <span class="text-wh-accent">${HELM}</span>`
        : vowIcon(ctx, unit)) +
      (aids.troll?.id === unit.id ? " \u{1F9CC}" : ""),
    others,
    chips,
  };
}

/**
 * What a panel of units reads while it draws, built once per render: the
 * Ld aids units may use besides their own, the army's units by id, the
 * effects in play, and who the General, BSB and Wizards are (alive or not)
 * @typedef {{
 *   aids: import("../types").LeadershipAids,
 *   units: Map<string, import("../../types").Unit>,
 *   effects: import("../../core/rules/effects.js").ActiveEffect[],
 *   roles: { general: string, bsb: string, wizards: Set<string> },
 * }} CardContext
 */

/**
 * @param {import("../../types").Army} army
 * @param {ReturnType<typeof import("../rules/leadership-data.js").buildCombatLeadershipData>} [lead]
 * @param {import("../../state.js").GameState} [game] - the game
 *   (else the saved one)
 * @returns {CardContext}
 */
export function cardContext(army, lead, game = currentGame()) {
  return {
    aids: buildLeadershipAids(army, lead, game),
    units: new Map(army.units.map((u) => [u.id, u])),
    effects: effectsInPlay(army, game),
    roles: {
      general: army.units.find((u) => u.isGeneral)?.id ?? "",
      bsb: army.units.find((u) => u.isBSB)?.id ?? "",
      // Wizards have a Level of Wizardry (not a Bastiladon's Bound spells)
      wizards: new Set(
        army.units
          .filter((u) => u.isCaster && u.wizardLevel !== null)
          .map((u) => u.id),
      ),
    },
  };
}

/**
 * The Leadership pill: base, and with ranks (Warband) when they raise it
 * @param {string} ld
 * @param {string | null} [withRanks]
 * @param {string | null} [was] - before a banner changed it
 * @returns {import("../../widgets/types").Pill}
 */
export function ldPill(ld, withRanks = null, was = null) {
  return {
    label: "Ld",
    value: withRanks ?? ld,
    ...(was || (withRanks && withRanks !== ld) ? { was: was ?? ld } : {}),
    tint: "accent",
    title: withRanks
      ? "Leadership (Warband: + Rank Bonus; not for Restraint or an Impetuous charge test)"
      : "Leadership",
  };
}

/**
 * What the General, BSB, a vow or a Troll lends, under their stats
 * (tapped, the rule); nothing while they're dead or fleeing
 * @param {CardContext} ctx
 * @param {string} id
 * @returns {import("../../widgets/types").Line[]}
 */
export function aidLinesOf(ctx, id) {
  const { general, bsb, vow, troll } = ctx.aids;
  const vowChip = vow.lenders.get(id);
  /**
   * @param {import("../../widgets/types").Chip} chip
   * @param {string} icon
   * @param {import("../../widgets/types").Tint | undefined} tint
   * @param {string} text
   * @returns {import("../../widgets/types").Line}
   */
  const line = (chip, icon, tint, text) => {
    registerChip(chip);
    return {
      icon,
      lead: chip.name,
      text,
      info: chip.key,
      ...(tint ? { tint } : {}),
    };
  };
  return [
    ...(vowChip
      ? [
          line(
            vowChip,
            `<span class="text-wh-accent">${HELM}</span>`,
            "accent",
            `Peasantry units within 6" may use this model's Ld`,
          ),
        ]
      : []),
    ...(troll && troll.id === id
      ? [
          line(
            troll.chip,
            "\u{1F9CC}",
            undefined,
            "Troll units within Command range may use this model's Ld",
          ),
        ]
      : []),
    ...(general && general.id === id
      ? [
          line(
            general.chip,
            "\u{1F451}",
            "accent",
            `units within ${general.range}" may use Ld ${general.ld ?? "—"}`,
          ),
        ]
      : []),
    ...(bsb && bsb.id === id
      ? [
          line(
            bsb.chip,
            "\u{1F6A9}",
            "combat",
            `units within ${bsb.range}" may re-roll Break tests`,
          ),
        ]
      : []),
  ];
}

/**
 * The effects in play on these units, as a band
 * @param {CardContext} ctx
 * @param {string[]} ids
 * @param {(e: import("../../core/rules/effects.js").ActiveEffect) => boolean} [only]
 * @returns {import("../../widgets/types").Band[]}
 */
export const effectsBand = (ctx, ids, only = () => true) => {
  const effects = ctx.effects.filter((e) => ids.includes(e.unitId) && only(e));
  return effects.length ? [{ kind: "effects", effects }] : [];
};

/**
 * Whether a unit has lost the Regeneration its profile has (its army's
 * animator is slain): its card doesn't list the rule then
 * @param {CardContext} ctx
 * @param {string | undefined} id
 * @param {string | null | undefined} regen - what it has now
 */
export const lostRegen = (ctx, id, regen) =>
  !regen && Boolean(ctx.units.get(id ?? "")?.regen);
