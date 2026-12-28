import { isRule, ruleLabel } from "../utils/rules.js";
import {
  ARMY_COMPOSITIONS,
  ARMY_SLUG_DEPLOYMENT_CARDS,
} from "../data/army-compositions.js";
import { hasWindsSetup } from "../core/rules/spendables.js";
import {
  currentGame,
  getStartTime,
  saveDeploymentTime,
  resetStartTime,
} from "../state.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { byId } from "../dom.js";
import { renderPanel } from "../widgets/render.js";
import { rowOf } from "../core/views/row-view.js";
import { screenFrame, screenTitle } from "../widgets/screen.js";
import {
  renderChaosRewardsPanel,
  bindChaosRewardsPanel,
} from "./chaos-rewards-panel.js";
import { loadStoredArmy } from "../army.js";

const DEPLOYMENT_RULE_IDS = [
  "scouts",
  "vanguard",
  "ambushers",
  "from the mists",
];
const POST_DEPLOYMENT_RULE_IDS = ["the arrow of kurnous"];

/**
 * The unit's resolved rules with one of these ids
 * @param {import("../types").Unit} unit
 * @param {string[]} ids
 */
function rulesWithIds(unit, ids) {
  return (unit.specialRules || []).filter((r) =>
    ids.some((id) => isRule(r, id)),
  );
}

/** @param {import("../types").Unit} unit */
const getDeploymentRules = (unit) => rulesWithIds(unit, DEPLOYMENT_RULE_IDS);
/** @param {import("../types").Unit} unit */
const getPostDeploymentRules = (unit) =>
  rulesWithIds(unit, POST_DEPLOYMENT_RULE_IDS);

/**
 * What a deployment rule says, from the unit's own resolved rule (so a
 * Renegade draft's version shows): its deployment entry (The Arrow of
 * Kurnous), else its description (Scouts, Vanguard), else its first step
 * entry (Ambushers only describes itself per step).
 * @param {import("../types").ResolvedRule} rule
 * @returns {string}
 */
function ruleDescription(rule) {
  const phaseEntries = (rule.phases ?? []).filter((p) => typeof p === "object");
  const deploymentEntry = phaseEntries.find(
    (p) => p.subPhaseId === "deployment",
  );
  return (
    deploymentEntry?.description ||
    rule.description ||
    phaseEntries[0]?.description ||
    ""
  );
}

function renderExplainer() {
  return `
    <div class="bg-wh-surface border border-wh-accent/20 rounded-lg p-4 mb-4">
      <h3 class="text-sm font-bold text-wh-accent mb-3">Deployment Sequence</h3>
      <ol class="space-y-1.5 text-sm text-wh-text list-decimal list-inside">
        <li>Roll off — higher result picks deployment zone and deploys first</li>
        <li>Alternate deploying one unit at a time. Characters may join a unit or deploy separately.</li>
        <li>After all other units: <span class="font-semibold">Scouts</span> deploy — must be placed >12" from all enemy models</li>
        <li>After Scouts: <span class="font-semibold">Vanguard</span> units make their Vanguard move — no march; cannot charge on turn 1</li>
        <li><span class="font-semibold">Ambushers</span> are held in reserve and arrive from round 2 onwards</li>
      </ol>
    </div>
  `;
}

/**
 * A unit's row: each of these rules of its, named, with what it says
 * @param {import("../types").Unit} unit
 * @param {import("../types").ResolvedRule[]} rules
 * @returns {import("../widgets/types").RowView}
 */
function deploymentRow(unit, rules) {
  return rowOf(unit, {
    chips: [],
    lines: rules.map((r) => ({
      lead: ruleLabel(r),
      text: ruleDescription(r),
      tint: /** @type {const} */ ("accent"),
    })),
  });
}

/**
 * @param {import("../data/types").DeploymentCard} card
 * @returns {string}
 */
function renderDeploymentCard(card) {
  return `
    <div class="bg-wh-surface border border-${card.colour}/30 rounded-lg p-4 mb-4">
      <div class="text-xs uppercase tracking-wider text-${card.colour} mb-2">${card.title}</div>
      <p class="text-sm text-wh-text mb-2">${card.description}</p>
      <ul class="space-y-1 text-xs text-wh-muted list-disc list-inside">
        ${card.items.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    </div>
  `;
}

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderDeploymentCards(army) {
  const slugCards = ARMY_SLUG_DEPLOYMENT_CARDS[army.armySlug] || [];
  const compositionCards =
    (army.composition &&
      ARMY_COMPOSITIONS[army.composition]?.deploymentCards) ||
    [];
  return [...slugCards, ...compositionCards].map(renderDeploymentCard).join("");
}

/**
 * Units with a deployment rule (Scouts, Vanguard, Ambushers…)
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderDeploymentUnits(army) {
  return renderPanel({
    colour: "phase",
    title: "Deployment Rules",
    rows: army.units
      .filter((u) => getDeploymentRules(u).length > 0)
      .map((u) => deploymentRow(u, getDeploymentRules(u))),
  });
}

/**
 * Units with a rule for after deployment (The Arrow of Kurnous)
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderPostDeploymentUnits(army) {
  return renderPanel({
    colour: "phase",
    title: "After Deployment",
    rows: army.units
      .filter((u) => getPostDeploymentRules(u).length > 0)
      .map((u) => deploymentRow(u, getPostDeploymentRules(u))),
  });
}

/**
 * @param {import("../types").Army} army
 */
export function renderDeploymentScreen(army) {
  renderScreen(() => {
    if (getStartTime() === null) {
      resetStartTime();
    }
    getApp().innerHTML = `
      ${screenFrame({
        header: renderSetupHeader(army, "deploy"),
        main: `
          ${screenTitle("Deployment", "The order of deployment, and your units with deployment rules.")}
          ${renderChaosRewardsPanel(army)}
          ${renderDeploymentCards(army)}
          ${renderExplainer()}
          ${renderDeploymentUnits(army)}
          ${renderPostDeploymentUnits(army)}
        `,
        mainClass: "flex-1 p-4 max-w-4xl mx-auto w-full",
        footer: navFooter(),
      })}
    `;

    byId("prev-btn").addEventListener("click", () => {
      navigate(
        hasWindsSetup(army, currentGame())
          ? "/winds-of-magic"
          : "/scenario-setup",
      );
    });

    byId("next-btn").addEventListener("click", () => {
      saveDeploymentTime(Date.now() - (getStartTime() ?? Date.now()));
      resetStartTime(); // seeds the timer for the game screen
      navigate("/first-turn");
    });
    bindSetupHeaderEvents();
    // a reward changes the character: read the army again, with it applied
    bindChaosRewardsPanel(() =>
      renderDeploymentScreen(loadStoredArmy() ?? army),
    );
  });
}
