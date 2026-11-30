import { isRule } from "../helpers.js";
import {
  ARMY_COMPOSITIONS,
  ARMY_SLUG_DEPLOYMENT_CARDS,
} from "../data/army-compositions.js";
import { getStartTime, saveDeploymentTime, resetStartTime } from "../state.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { getApp, renderScreen } from "./_app.js";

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

const getDeploymentRules = (unit) => rulesWithIds(unit, DEPLOYMENT_RULE_IDS);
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
 * @param {import("../types").Unit} unit
 * @returns {string}
 */
function renderUnitCard(unit) {
  const rules = getDeploymentRules(unit);
  return `
    <div class="p-2 rounded border border-wh-border bg-wh-card mb-2">
      <div class="text-sm font-semibold text-wh-text">${unit.name}</div>
      ${rules
        .map((r) => {
          const desc = ruleDescription(r);
          return `
          <div class="mt-1">
            <span class="text-xs text-wh-accent font-semibold">${r.displayName}</span>
            ${desc ? `<div class="text-xs text-wh-muted mt-0.5">${desc}</div>` : ""}
          </div>
        `;
        })
        .join("")}
    </div>
  `;
}

/**
 * @param {import("../types").DeploymentCard} card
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
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderDeploymentUnits(army) {
  const units = army.units.filter((u) => getDeploymentRules(u).length > 0);
  if (units.length === 0) return "";
  return `
    <div>
      <h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">Deployment Rules</h3>
      ${units.map(renderUnitCard).join("")}
    </div>
  `;
}

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderPostDeploymentUnits(army) {
  const units = army.units.filter((u) => getPostDeploymentRules(u).length > 0);
  if (units.length === 0) return "";
  const cardsHtml = units
    .map((unit) => {
      const rules = getPostDeploymentRules(unit);
      return rules
        .map((r) => {
          const desc = ruleDescription(r);
          return `
          <div class="p-2 rounded border border-wh-border bg-wh-card mb-2">
            <div class="text-sm font-semibold text-wh-text">${unit.name}</div>
            <div class="mt-1">
              <span class="text-xs text-wh-accent font-semibold">${r.displayName}</span>
              ${desc ? `<div class="text-xs text-wh-muted mt-0.5">${desc}</div>` : ""}
            </div>
          </div>`;
        })
        .join("");
    })
    .join("");
  return `
    <div class="mt-4">
      <h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">After Deployment</h3>
      ${cardsHtml}
    </div>
  `;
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
      <div class="min-h-dvh flex flex-col">
        ${renderSetupHeader(army, "deploy")}
        <main class="flex-1 p-4 max-w-4xl mx-auto w-full">
          <div class="mb-4">
            <h2 class="text-2xl font-bold text-wh-text">Deployment</h2>
            <p class="text-sm text-wh-muted mt-1">The order of deployment, and your units with deployment rules.</p>
          </div>
          ${renderDeploymentCards(army)}
          ${renderExplainer()}
          ${renderDeploymentUnits(army)}
          ${renderPostDeploymentUnits(army)}
        </main>
        <footer class="sticky bottom-0 bg-wh-surface border-t border-wh-border p-3">
          <div class="max-w-2xl mx-auto flex gap-3">
            <button id="prev-btn"
              class="flex-1 py-3 rounded-lg font-semibold text-lg transition-colors bg-wh-card text-wh-text hover:bg-wh-border">
              &#8592; Back
            </button>
            <button id="next-btn"
              class="flex-1 py-3 rounded-lg font-bold text-lg transition-colors bg-wh-accent text-wh-bg hover:bg-wh-accent-dim">
              Next &#8594;
            </button>
          </div>
        </footer>
      </div>
    `;

    document.getElementById("prev-btn").addEventListener("click", () => {
      navigate("/scenario-setup");
    });

    document.getElementById("next-btn").addEventListener("click", () => {
      saveDeploymentTime(Date.now() - getStartTime());
      resetStartTime(); // seeds the timer for the game screen
      navigate("/first-turn");
    });
    bindSetupHeaderEvents();
  });
}
