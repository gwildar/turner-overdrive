import { confirmNewGame } from "./game-header.js";
import { leftToSpend } from "../core/rules/spendables.js";
import { currentGame } from "../state.js";
import { spendButton } from "../tools/launchers.js";
import { headerFrame } from "../widgets/header.js";

const SETUP_PHASES = [
  { id: "spells", label: "Select Spells", bg: "bg-wh-setup-spells" },
  { id: "characters", label: "Formations", bg: "bg-wh-setup-characters" },
  { id: "scenario", label: "Scenario", bg: "bg-wh-setup-scenario" },
  { id: "deploy", label: "Deploy", bg: "bg-wh-setup-deploy" },
  { id: "first-turn", label: "First Turn", bg: "bg-wh-setup-first-turn" },
];

/**
 * @param {import("../types").Army} army
 * @param {string} currentPhaseId
 * @returns {string}
 */
export function renderSetupHeader(army, currentPhaseId) {
  const currentIdx = SETUP_PHASES.findIndex((p) => p.id === currentPhaseId);
  return headerFrame({
    title: [`<span class="font-mono font-black text-wh-accent">Setup</span>`],
    name: `<span class="text-sm text-wh-accent hidden sm:inline">${army.name}</span>`,
    tools: [
      // the Channelling dice are rolled before the game
      // (not on the Scenario screen: its options save on Next)
      currentPhaseId === "scenario"
        ? ""
        : spendButton({ ...leftToSpend(army, currentGame()), uses: null }),
    ],
    newGameId: "setup-new-game-btn",
    bar: SETUP_PHASES.map((phase, idx) => {
      const isCurrent = idx === currentIdx;
      const isPast = idx < currentIdx;
      return `<div class="flex-1 text-center">
            <div class="h-1.5 rounded-full mb-1 transition-all ${
              isCurrent
                ? phase.bg
                : isPast
                  ? `${phase.bg} opacity-40`
                  : "bg-wh-border"
            }"></div>
            <span class="text-[10px] ${isCurrent ? "text-wh-text font-semibold" : "text-wh-muted"}">${phase.label}</span>
          </div>`;
    }).join(""),
  });
}

/** No Home button: the first screen's Back goes to the start screen */
export function bindSetupHeaderEvents() {
  document
    .getElementById("setup-new-game-btn")
    ?.addEventListener("click", confirmNewGame);
}
