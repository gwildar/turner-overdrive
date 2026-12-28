/**
 * A combat card's controls band: casualties, the Blessing of the Lady,
 * the formation switch and its ranks
 */
import { casualtyBand } from "../../core/views/casualty-band.js";
import { gazeControl } from "../../core/views/gaze-control.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";
import {
  FORMATION_NAMES,
  FORMATION_RULE,
} from "../../core/rules/formations.js";

/**
 * Bretonnia: the unit's Blessing of the Lady. Having it: tap when it's
 * lost (it fled, or a character refused a challenge). Lost: tap to undo.
 * Exiles, not yet earned: tap when it's earned (Reclaimed Glory).
 * @param {import("../types").BlessingState | null | undefined} blessing
 * @param {string} [unitId]
 * @returns {import("../../widgets/types").Control | null}
 */
export function blessingControl(blessing, unitId) {
  if (!blessing || !unitId) return null;
  const action = blessing.has ? "lose" : blessing.lost ? "restore" : "gain";
  return {
    label: "✝ Blessing",
    data: { blessingUnit: unitId, blessingAction: action },
    pressed: blessing.has,
    look: blessing.has ? "on" : blessing.lost ? "lost" : "pending",
    title: {
      lose: "Tap when lost: the unit flees, or a character refuses a challenge",
      restore: "Lost. Tap to undo",
      gain: "Reclaimed Glory: tap when earned (an overrun, contact with a fleeing enemy in a charge or pursuit, or a character killing an enemy character in a challenge)",
    }[action],
    ...(blessing.lost
      ? { note: "lost" }
      : !blessing.has
        ? { note: "not yet earned" }
        : {}),
  };
}

/**
 * A unit's formation: a switch of those it may adopt (Open Order |
 * Skirmish); its ranks and Rank Bonus as a line (a single formation opens
 * its rule there); Blunted and Disrupted
 * @param {import("../types").CombatCard} card
 * @returns {{ controls: import("../../widgets/types").Control[], lines: import("../../widgets/types").Line[] }}
 */
export function formationParts(card) {
  const now = card.formationNow;
  const f = card.formation;
  const options = card.formationOptions ?? [];
  /** @type {import("../../widgets/types").Control[]} */
  const controls =
    now && options.length >= 2
      ? options.map((o) => ({
          label: FORMATION_NAMES[o],
          data: { formationMode: o, unit: card.unitId ?? "" },
          pressed: o === now,
          look: /** @type {const} */ ("good"),
        }))
      : [];
  const named =
    now && options.length < 2
      ? `${ruleLinkFor(FORMATION_RULE[now], FORMATION_NAMES[now], { hostId: card.unitId ?? "", owner: card.unitName ?? "", version: card.rulesVersion })} · `
      : "";
  /** @type {import("../../widgets/types").Line[]} */
  const lines = [];
  if (!f) {
    if (named || now === "skirmish")
      lines.push({
        tint: "muted",
        text: `${named}${now === "skirmish" ? "no Rank Bonus" : ""}`.replace(
          / · $/,
          "",
        ),
      });
    return { controls, lines };
  }
  lines.push({
    tint: "muted",
    text: `${named}${
      f.disrupted
        ? "Disrupted: no Rank Bonus"
        : f.mode === "lance"
          ? `Lance ${f.rankSizes.join("·")} · Ranks +${f.bonus}${f.lanceBonus ? " · Lance +1" : ""}`
          : `${f.blunted ? "Blunted: " : ""}${f.width} wide × ${f.ranks} · Ranks +${f.bonus}`
    }`,
  });
  // a Lance that's flanked or fails to make contact is blunted
  if (f.canLance && (f.mode === "lance" || f.blunted))
    controls.push({
      label: "Blunted",
      data: {
        bluntedUnit: card.unitId ?? "",
        reformWidth: String(f.completeRanks),
      },
      pressed: f.blunted,
      title: `Reforms into Close Order, ${f.completeRanks} wide`,
    });
  if (f.mode === "ranks")
    controls.push({
      label: "Disrupted",
      data: { disruptedUnit: card.unitId ?? "" },
      pressed: f.disrupted,
    });
  if (!f.disrupted && f.casualtiesBeforeDrop === 0)
    lines.push({ text: "Next casualty loses a rank", tint: "combat" });
  return { controls, lines };
}

/**
 * The controls band: casualties, the Blessing, the formation
 * @param {string | undefined} id
 * @param {import("../../core/types").Casualties | null | undefined} casualties
 * @param {import("../types").BlessingState | null | undefined} blessing
 * @param {{ character?: boolean, formation?: ReturnType<typeof formationParts>, gaze?: string | null }} [opts] -
 *   gaze: what makes it roll on the Gaze of the Gods table
 * @returns {import("../../widgets/types").Band[]}
 */
export function controlsBand(
  id,
  casualties,
  blessing,
  { character = false, formation, gaze } = {},
) {
  const c =
    casualties && id
      ? casualtyBand(
          id,
          casualties,
          character ? { character: true } : { context: "combat" },
        )
      : null;
  const bless = blessingControl(blessing, id);
  const controls = [
    ...(c?.controls ?? []),
    ...(bless ? [bless] : []),
    ...(formation?.controls ?? []),
    ...(gaze && id ? [gazeControl(id, gaze)] : []),
  ];
  const lines = [...(formation?.lines ?? []), ...(c?.lines ?? [])];
  if (!c && !controls.length && !lines.length) return [];
  return [{ kind: "controls", counters: c?.counters ?? [], controls, lines }];
}
