import { resumeGamePath } from "./resume.js";
import "@fontsource/im-fell-english-sc/latin-400.css";
import "./style.css";
import {
  clearAll,
  getFirstTurn,
  getStorageVersion,
  saveStorageVersion,
  STORAGE_VERSION,
  resetStartTime,
  saveRound,
  savePhaseIndex,
  saveIsOpponentTurn,
} from "./state.js";
import { showErrorOverlay, isAppError } from "./error-overlay.js";
import { installInfoModal } from "./tools/info-sheet.js";
import { PHASES, subPhaseToIndex } from "./phases.js";
import { router, navigate } from "./navigate.js";
import { renderLibraryScreen } from "./screens/library.js";
import { loadStoredArmy, prepareStoredArmy } from "./army.js";
import { installToolLaunchers } from "./tools/open-tools.js";

import { renderSetupScreen } from "./screens/setup.js";
import { renderGameScreen } from "./screens/game.js";
import { renderFirstTurnScreen } from "./screens/first-turn.js";
import { renderOpponentTurnScreen } from "./screens/opponent-turn.js";
import { renderChargeOddsScreen } from "./screens/charge-odds.js";
import { renderAboutScreen } from "./screens/about.js";
import { renderFeedbackScreen } from "./screens/feedback.js";
import { renderUnitAssignmentScreen } from "./screens/unit-assignment.js";
import { renderDeploymentScreen } from "./screens/deployment.js";
import { renderGameOverScreen } from "./screens/game-over.js";
import { renderSpellSelectionScreen } from "./screens/spell-selection-screen.js";
import { renderScenarioSetupScreen } from "./screens/scenario-setup.js";
import { renderWindsSetupScreen } from "./screens/winds-setup.js";

/**
 * Run a screen that needs an army, or go back to setup without one
 * @param {(army: import("./types").Army) => void} fn
 */
function guardArmy(fn) {
  const army = loadStoredArmy();
  if (!army) {
    navigate("/");
    return;
  }
  fn(army);
}

router
  .on("/", () => renderLibraryScreen())
  .on("/army", () => renderSetupScreen())
  .on("/unit-assignment", () => guardArmy(renderUnitAssignmentScreen))
  .on("/spell-selection", () => guardArmy(renderSpellSelectionScreen))
  .on("/scenario-setup", () => guardArmy(renderScenarioSetupScreen))
  .on("/winds-of-magic", () => guardArmy(renderWindsSetupScreen))
  .on("/deployment", () => guardArmy(renderDeploymentScreen))
  .on("/first-turn", () => guardArmy(renderFirstTurnScreen))
  .on("/charge-odds", () => guardArmy(renderChargeOddsScreen))
  .on("/about", () => renderAboutScreen())
  .on("/feedback", () => renderFeedbackScreen())
  .on("/game-over", () => guardArmy(renderGameOverScreen))
  .on("/game/:round/:phase/:subphase", ({ data }) => {
    guardArmy((army) => {
      const idx = subPhaseToIndex(data.phase, data.subphase);
      if (idx === -1) {
        navigate("/");
        return;
      }
      saveRound(Number(data.round));
      saveIsOpponentTurn(false);
      savePhaseIndex(idx);
      renderGameScreen(army);
    });
  })
  .on("/opponent/:round/:phase", ({ data }) => {
    guardArmy((army) => {
      const idx = PHASES.findIndex((p) => p.id === data.phase);
      if (idx === -1) {
        navigate("/");
        return;
      }
      saveRound(Number(data.round));
      saveIsOpponentTurn(true);
      savePhaseIndex(idx);
      renderOpponentTurnScreen(army);
    });
  })
  .notFound(() => {
    const army = loadStoredArmy();
    if (!army || !getFirstTurn()) {
      navigate("/");
    } else {
      navigate(resumeGamePath());
    }
  });

// ─── Init ───────────────────────────────────────────────────────────────────

if (getStorageVersion() !== STORAGE_VERSION) {
  clearAll();
  saveStorageVersion(STORAGE_VERSION);
}

resetStartTime();

// Uncaught errors in the app's own code show the overlay; anything else
// (the browser's or an extension's scripts) is only logged
window.addEventListener("error", (e) => {
  if (isAppError(e.error, e.filename)) showErrorOverlay(e.error);
  else console.warn("Ignored error from outside the app:", e.message);
});

window.addEventListener("unhandledrejection", (e) => {
  if (isAppError(e.reason)) showErrorOverlay(e.reason);
  else console.warn("Ignored rejection from outside the app:", e.reason);
});

// A stored Battle Builder list is converted with the current catalog
// before the first screen reads it
prepareStoredArmy().then(() => {
  try {
    router.resolve();
  } catch (err) {
    showErrorOverlay(err);
  }
});

installToolLaunchers();
installInfoModal();

// Offline cache and automatic updates (see pwa.js); not in dev or tests
if (import.meta.env.PROD)
  import("./pwa.js").then((pwa) => pwa.setupAutoUpdate());
