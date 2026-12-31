/**
 * Start of Turn, once whoever animates an undead army is slain: each undead
 * unit's Leadership to test on, and its losses to record
 */
import { casualtyBand } from "../../core/views/casualty-band.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";
import { animatedBy, animusLost } from "../../core/rules/animus.js";
import { armyLeft } from "../../core/rules/army-losses.js";
import { casualtiesOf } from "../../core/rules/casualties.js";
import { currentGame } from "../../state.js";
import { renderPanel } from "../../widgets/render.js";
import { leadershipView } from "./leadership-panel.js";

/**
 * @param {import("../../types").Army} army - with its destroyed units
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function undeadTestsView(army) {
  const game = currentGame();
  const lost = animusLost(army, game);
  if (!lost) return null;
  const { rule, slain, sure } = lost;
  const units = new Map(army.units.map((u) => [u.id, u]));
  const animated = (/** @type {string} */ id) => {
    const unit = units.get(id);
    return unit !== undefined && animatedBy(unit, rule);
  };
  const view = leadershipView(armyLeft(army, game), rule.displayName, {
    only: (ids) => ids.some(animated),
  });
  if (!view) return null;
  /** Its losses to count down, without the buttons the cards have */
  const losses = (/** @type {string} */ id, character = false) => {
    const unit = units.get(id);
    if (!unit || !animated(id)) return [];
    const band = casualtyBand(
      id,
      { ...casualtiesOf(unit, {}, game), tracked: [] },
      { character },
    );
    return [{ ...band, controls: [] }];
  };
  const names = slain.map((u) => u.name).join(" and ");
  const link = ruleLinkFor(rule.displayName, rule.displayName, {
    hostId: slain[0].id,
    owner: slain[0].name,
    version: slain[0].rulesVersion,
  });
  return {
    ...view,
    intro: `<p class="text-xs text-wh-muted">${sure ? `${names} slain` : `${names} slain, if they were the one`} (${link}): each unit tests Leadership now, and loses a Wound for each point it fails by. No Regeneration.</p>`,
    rows: view.rows.map((r) => ({
      ...r,
      bands: losses(r.unitId),
      joined: r.joined.map((c) => ({ ...c, bands: losses(c.unitId, true) })),
    })),
  };
}

/** @param {import("../../types").Army} army */
export const renderUndeadTests = (army) => renderPanel(undeadTestsView(army));
