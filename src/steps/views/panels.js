/**
 * The panels a step of your turn shows, by id. Each step names its panels
 * in phases.js, in order, and says when it shows at all (shownWhen).
 */
import { PHASES } from "../../phases.js";
import { currentGame, getRound, getScenarioOptions } from "../../state.js";
import { armyLeft } from "../../core/rules/army-losses.js";
import { hasRule } from "../../utils/rules.js";
import { hasRuleWith } from "../../core/rules/characters.js";
import { COMMAND_BUFFS, itemBuffs } from "../../data/buffs.js";
import { renderPanel } from "../../widgets/render.js";
import { renderMagicPanel } from "../../magic/views/magic.js";
import { renderShootingContext } from "../../shooting/views/shooting.js";
import { renderCombatWeaponsContext } from "../../combat/views/combat-card.js";
import { renderCombatLeadershipContext } from "../../combat/views/leadership-panel.js";
import { renderChargeContext } from "../../movement/views/charge.js";
import {
  renderMovementStatsContext,
  renderReserveMoveContext,
} from "../../movement/views/movement.js";
import { renderRandomMoverContext } from "../../movement/views/random-mover.js";
import { renderPledgesContext } from "../../scoring/views/pledges.js";
import { animusLost } from "../../core/rules/animus.js";
import { renderUndeadTests } from "../../combat/views/undead-tests.js";
import { itemShownAt } from "../../core/rules/items.js";
import { hasRulesAt } from "../../core/rules/rules-at-step.js";
import { renderUnitsPanel } from "./units-panel.js";
import {
  renderArmyStatus,
  renderLossesPanel,
  regrowBands,
} from "../../scoring/views/losses.js";
import { renderFleeContext } from "../../movement/views/flee.js";
import { renderScoringUI } from "../../scoring/views/scoring.js";
import { renderSpecialFeaturesTable } from "../../widgets/special-features-table.js";
import {
  renderCommandAbilities,
  renderStartOfTurnRolls,
} from "./effects-panels.js";

/**
 * @typedef {import("../../types").Army} Army
 * @typedef {import("../../types").Step} Step
 * @typedef {import("../../types").PanelWhen} PanelWhen
 * @typedef {ReturnType<typeof import("../../core/rules/step-chips.js").stepInfo>} StepInfo
 */

/** @type {Record<import("../../types").PanelId, (army: Army, step: Step, info: StepInfo) => string>} */
export const PANELS = {
  "special-features": () => renderSpecialFeaturesTable(),
  "start-of-turn-rolls": (army) => renderStartOfTurnRolls(army),
  // an undead army whose General or Hierophant is slain
  "undead-tests": (army) => renderUndeadTests(army),
  // abilities tested now whose effect lasts (Eternal Taskmaster…)
  "command-abilities": (army) => renderCommandAbilities(army),
  // Enchantments and Hexes; Wizards with no spells chosen: say so, rather
  // than an empty step
  spells: (army, step) => {
    const magic = renderMagicPanel(army, step.id, ["enchantment", "hex"]);
    const wizards = army.units.filter((u) => u.isCaster);
    if (magic || !wizards.length) return magic;
    return renderPanel({
      colour: "magic",
      title: "Magic",
      rows: [],
      after: `<p class="text-sm text-wh-muted">No spells chosen for ${wizards.map((w) => w.name).join(", ")}. <a href="/spell-selection" data-nav class="text-wh-accent hover:underline">Choose spells</a></p>`,
    });
  },
  "missiles-and-vortices": (army, step) =>
    renderMagicPanel(army, step.id, ["magic-missile", "magical-vortex"]),
  conveyance: (army, step) => renderMagicPanel(army, step.id, ["conveyance"]),
  "rally-leadership": (army) =>
    renderCombatLeadershipContext(army, "Rally Leadership", { rally: true }),
  charge: (army) => renderChargeContext(army),
  "random-movers": (army) => renderRandomMoverContext(army),
  flee: (army) => renderFleeContext(army),
  "movement-stats": (army) => renderMovementStatsContext(army),
  shooting: (army) => renderShootingContext(army),
  "reserve-move": (army) => renderReserveMoveContext(army),
  // Choose & Fight also covers Calculate Combat Result and Break Test;
  // assailment spells and the General's and BSB's aids are on the cards
  "combat-weapons": (army) => renderCombatWeaponsContext(army),
  "army-status": (army) => renderArmyStatus(army),
  losses: (army) => renderLossesPanel(army),
  pledges: (army) => renderPledgesContext(army),
  scoring: (army) => renderScoringUI(army),
  // units no panel showed get theirs here
  units: (army, _step, info) => renderUnitsPanel(army, info, "Units"),
  // a War Hydra regrows Wounds (If One Head Is Severed…): its Wounds,
  // which set its Serrated Maws' attacks, can go back up
  "units-regrowing-wounds": (army, _step, info) =>
    renderUnitsPanel(army, info, "Units", {
      extraBands: (u) =>
        hasRuleWith(u, "regrowsWounds") ? regrowBands(u) : [],
    }),
};

/**
 * Panels with the destroyed units too: where losses are recorded (and taken
 * back), the score, and what follows from who's slain
 * @type {Set<import("../../types").PanelId>}
 */
const WITH_DESTROYED = new Set([
  "undead-tests",
  "combat-weapons",
  "army-status",
  "losses",
  "pledges",
  "scoring",
]);

/** @param {Step} step */
const phaseOf = (step) =>
  /** @type {import("../../types").Phase} */ (
    PHASES.find((p) => p.subPhases.includes(step))
  );

/**
 * Whether any of `when`'s conditions holds for this army now
 * @param {Army} all - with its destroyed units
 * @param {Step} step
 * @param {PanelWhen} when
 */
function whenHolds(all, step, when) {
  const game = currentGame();
  if (when.animusLost && animusLost(all, game)) return true;
  const army = armyLeft(all, game, step.id);
  if (when.scenario && getScenarioOptions()[when.scenario]) return true;
  const field = when.unitsWithField;
  if (field && army.units.some((u) => hasRuleWith(u, field))) return true;
  if (when.stepRules && hasRulesAt(army, step.id, getRound())) return true;
  if (
    when.commandBuffs &&
    army.units.some(
      (u) =>
        Object.keys(COMMAND_BUFFS).some((id) => hasRule(u, id)) ||
        itemBuffs(u).length > 0,
    )
  )
    return true;
  if (
    when.items &&
    army.units.some((unit) =>
      (unit.magicItems || []).some(
        (item) => item && itemShownAt(item, phaseOf(step).id, step.id),
      ),
    )
  )
    return true;
  return false;
}

/**
 * Whether this army shows the step: not one it skips, and with something
 * to show if the step says what (no empty Start of Turn), from the units
 * it has left
 * @param {Army} army
 * @param {Step} step
 */
export function stepShown(army, step) {
  if ((army.skipPhases || []).includes(step.id)) return false;
  return !step.shownWhen || whenHolds(army, step, step.shownWhen);
}

/**
 * A step's panels, in its order, each whose condition holds
 * @param {Army} army
 * @param {Step} step
 * @param {StepInfo} info - the step's chips
 */
export function renderStepPanels(army, step, info) {
  const left = armyLeft(army, currentGame(), step.id);
  return (step.panels ?? [])
    .filter((p) => !p.when || whenHolds(army, step, p.when))
    .map((p) =>
      PANELS[p.id](WITH_DESTROYED.has(p.id) ? army : left, step, info),
    )
    .join("");
}
