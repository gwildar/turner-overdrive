/**
 * The setup's steps, in order: the header's bar, and each screen's Back
 * and Next, follow it
 */
import { getCasters } from "../army.js";
import { hasWindsSetup } from "../core/rules/spendables.js";
import { currentGame } from "../state.js";

/** @typedef {{ id: string, label: string, bg: string, path: string }} SetupStep */

/** @satisfies {Record<string, Omit<SetupStep, "id">>} */
const STEPS = {
  characters: {
    label: "Formations",
    bg: "bg-wh-setup-characters",
    path: "/unit-assignment",
  },
  scenario: {
    label: "Scenario",
    bg: "bg-wh-setup-scenario",
    path: "/scenario-setup",
  },
  winds: { label: "Magic", bg: "bg-wh-setup-winds", path: "/winds-of-magic" },
  spells: {
    label: "Spells",
    bg: "bg-wh-setup-spells",
    path: "/spell-selection",
  },
  deploy: { label: "Deploy", bg: "bg-wh-setup-deploy", path: "/deployment" },
  "first-turn": {
    label: "First Turn",
    bg: "bg-wh-setup-first-turn",
    path: "/first-turn",
  },
};

/** @typedef {keyof typeof STEPS} StepId */

/**
 * The steps this army's setup has. Channelling dice are rolled before
 * spells (one can re-roll a spell), ploys drawn after them
 * @param {import("../types").Army} army
 * @returns {SetupStep[]}
 */
export function setupSteps(army) {
  const game = currentGame();
  /** @type {StepId[]} */
  const winds = hasWindsSetup(army, game) ? ["winds"] : [];
  /** @type {StepId[]} */
  const spells = getCasters(army).length ? ["spells"] : [];
  /** @type {StepId[]} */
  const ids = [
    "characters",
    "scenario",
    ...(game.scenarioOptions.winds === "ploys"
      ? [...spells, ...winds]
      : [...winds, ...spells]),
    "deploy",
    "first-turn",
  ];
  return ids.map((id) => ({ id, ...STEPS[id] }));
}

/**
 * Where a step's Back (by -1) or Next (by 1) goes; before the first, the
 * army
 * @param {import("../types").Army} army
 * @param {StepId} id
 * @param {-1 | 1} by
 */
export function stepFrom(army, id, by) {
  const steps = setupSteps(army);
  return steps[steps.findIndex((s) => s.id === id) + by]?.path ?? "/army";
}
