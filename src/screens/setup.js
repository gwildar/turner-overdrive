import { WHATS_NEW, WHATS_NEW_FIXES } from "../data/whats-new.js";
import { resumeGamePath } from "../resume.js";
import { version } from "../../package.json";
import { loadStoredArmy } from "../army.js";
import { unitLabel } from "../utils/unit-name.js";
import {
  getFirstTurn,
  getSupplementVersion,
  saveSupplementVersion,
} from "../state.js";
import {
  supplementVersions,
  findSupplementVersion,
} from "../data/supplements/index.js";

import { formatSlug } from "../utils/format.js";
import { navigate } from "../navigate.js";
import { getApp, renderScreen } from "./_app.js";
import { roleTags } from "../utils/roles.js";
import { dataOf } from "../dom.js";
import { screenFrame } from "../widgets/screen.js";

/** The screen's own state: it lasts from one render to the next */
const ui = {
  /** The army's import warnings, shown on the summary */
  currentWarnings: /** @type {import("../state/types").ArmyWarning[]} */ ([]),
};

/**
 * @param {import("../state/types").ArmyWarning[]} w
 */
export function setCurrentWarnings(w) {
  ui.currentWarnings = w;
}

/**
 * The start screens' frame: the header (title, About) and What's New
 * around their main content
 * @param {string} main
 */
export function homeShell(main) {
  return `
      ${screenFrame({
        header: `        <header class="bg-wh-surface p-4 border-b border-wh-border">
          <div class="flex justify-between items-center max-w-2xl mx-auto">
            <h1 class="flex items-center gap-2 text-xl font-bold text-wh-accent text-left whitespace-nowrap"><img src="/logo-96.png" alt="" width="32" height="32" class="w-8 h-8 rounded-full" />Turner Overdrive</h1>
            <div class="flex items-center gap-2">
              <button id="about-btn" class="px-3 py-1.5 rounded-lg border border-wh-border text-sm text-wh-muted hover:border-wh-accent hover:text-wh-accent transition-colors">About</button>
            </div>
          </div>
        </header>
`,
        main: `
          ${renderWhatsNew()}
          ${main}
        `,
      })}
    `;
}

/** The header's About button */
export function bindHomeShell() {
  document.getElementById("about-btn")?.addEventListener("click", () => {
    navigate("/about");
  });
}

/**
 * The army being played (/army): its units, warnings and rules version,
 * and Start or Continue Game. Without one, the army library.
 */
export function renderSetupScreen() {
  const army = loadStoredArmy();
  if (!army) {
    navigate("/");
    return;
  }
  renderScreen(() => {
    getApp().innerHTML = homeShell(renderArmySummary(army, ui.currentWarnings));
    bindArmyActions();
    bindHomeShell();

    for (const select of document.querySelectorAll(
      "select[data-supplement-composition]",
    )) {
      select.addEventListener("change", (e) => {
        const el = /** @type {HTMLSelectElement} */ (e.target);
        saveSupplementVersion(dataOf(el, "supplementComposition"), el.value);
        renderSetupScreen();
      });
    }
  });
}

/**
 * Rules version picker for a Renegade (legacy army) list, shown on the army
 * card. Nothing for armies without a choice of community supplement versions.
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderSupplementVersionPicker(army) {
  const { composition } = army;
  if (!composition) return "";
  const versions = supplementVersions(composition);
  if (versions.length < 2) return "";
  const chosen = findSupplementVersion(
    composition,
    getSupplementVersion(composition),
  );
  return `
    <label class="flex items-center gap-2 mt-2 text-sm text-wh-muted">
      Rules version
      <select data-supplement-composition="${army.composition}" aria-label="Rules version"
        class="bg-wh-card border border-wh-border rounded px-2 py-1 text-sm text-wh-text">
        ${versions
          .map(
            (v) =>
              `<option value="${v.id}" ${v.id === chosen?.id ? "selected" : ""}>${v.label}</option>`,
          )
          .join("")}
      </select>
    </label>`;
}

function renderWhatsNew() {
  /** @param {string} title */
  const heading = (title) =>
    `<p class="text-wh-text font-semibold text-xs uppercase tracking-wider mb-1">${title}</p>`;
  const notes = WHATS_NEW.map(
    ({ title, text }, i) =>
      `<div${i === 0 ? ' class="pt-3"' : ""}>${heading(title)}<p class="text-xs">${text}</p></div>`,
  );
  if (WHATS_NEW_FIXES.length)
    notes.push(
      `<div>${heading("Fixes")}<ul class="text-xs list-disc list-inside space-y-0.5">${WHATS_NEW_FIXES.map((f) => `<li>${f}</li>`).join("")}</ul></div>`,
    );
  return `
    <details class="mb-4 group">
      <summary class="flex items-center justify-between cursor-pointer list-none py-2 px-3 rounded-lg border border-wh-border bg-wh-surface hover:border-wh-accent transition-colors">
        <span class="text-sm font-semibold text-wh-accent">&#9733; What's New — v${version}</span>
        <span class="text-wh-muted text-xs group-open:hidden">Show</span>
        <span class="text-wh-muted text-xs hidden group-open:inline">Hide</span>
      </summary>
      <div class="mt-2 px-3 pb-3 space-y-2 text-sm text-wh-muted border border-wh-border border-t-0 rounded-b-lg bg-wh-surface">
        ${notes.join("")}
      </div>
    </details>
  `;
}

/**
 * @param {import("../state/types").ArmyWarning[]} warnings
 * @returns {string}
 */
function renderWarningPanel(warnings) {
  /** @type {Record<string, string[]>} */
  const byUnit = {};
  for (const w of warnings) {
    if (!byUnit[w.unitName]) byUnit[w.unitName] = [];
    byUnit[w.unitName].push(w.message);
  }
  const unitHtml = Object.entries(byUnit)
    .map(
      ([name, messages]) => `
      <div class="mb-2 last:mb-0">
        <div class="font-semibold text-sm text-wh-warn-text">${name}</div>
        ${messages.map((m) => `<div class="text-sm text-wh-muted ml-2">• ${m}</div>`).join("")}
      </div>`,
    )
    .join("");
  const count = warnings.length;
  return `
    <div id="validation-warnings" class="mb-4 p-3 rounded-lg border border-wh-warn/40 bg-wh-warn/10">
      <div class="flex justify-between items-start">
        <span class="text-wh-warn text-sm font-semibold">&#9888; ${count} warning${count !== 1 ? "s" : ""} — check before playing</span>
        <button id="dismiss-warnings-btn" class="text-wh-muted hover:text-wh-text transition-colors text-sm ml-3 leading-none">&#215;</button>
      </div>
      <div class="mt-2">${unitHtml}</div>
    </div>`;
}

/**
 * @param {import("../types").Army} army
 * @param {import("../state/types").ArmyWarning[]} [warnings]
 * @returns {string}
 */
export function renderArmySummary(army, warnings = []) {
  const totalPts = army.units.reduce((sum, u) => sum + u.points, 0);
  const totalUS = army.units.reduce((sum, u) => sum + (u.unitStrength ?? 0), 0);

  return `
    <div class="mt-4">
      <div class="bg-wh-surface rounded-lg border border-wh-border p-4 mb-4">
        <div class="flex justify-between items-start mb-3">
          <div>
            <h2 class="text-xl font-bold text-wh-accent">${army.name}</h2>
            <p class="text-wh-muted text-sm">${army.faction}${army.composition ? " — " + formatSlug(army.composition) : ""}</p>
            <p class="text-wh-muted text-sm">Total Army Unit Strength ${totalUS}</p>
            ${renderSupplementVersionPicker(army)}
          </div>
          <div class="text-right">
            <div class="text-wh-accent font-mono text-lg">${totalPts} pts</div>
          </div>
        </div>

        <div class="space-y-1 mb-4">
          ${renderUnitList(army)}
        </div>

        ${warnings.length > 0 ? renderWarningPanel(warnings) : ""}

        <div class="flex gap-2">
          <button id="start-game-btn"
            class="flex-1 bg-wh-accent text-wh-bg py-3 rounded-lg font-bold text-lg
                   hover:bg-wh-accent-dim transition-colors">
            ${getFirstTurn() ? "Continue Game" : "Start Game"}
          </button>
          <button id="back-to-armies-btn"
            class="bg-wh-card text-wh-muted px-4 py-3 rounded-lg border border-wh-border
                   hover:text-wh-text hover:border-wh-accent transition-colors">
            Back to armies
          </button>
        </div>
        <button id="charge-odds-btn"
          class="mt-2 w-full bg-wh-card text-wh-text py-2 rounded-lg border border-wh-border
                 hover:border-wh-accent transition-colors">
          Charge odds
        </button>
      </div>

    </div>
  `;
}

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
function renderUnitList(army) {
  const categories = [
    "characters",
    "lords",
    "heroes",
    "core",
    "special",
    "rare",
    "mercenaries",
    "allies",
  ];
  let html = "";

  for (const cat of categories) {
    const units = army.units.filter((u) => u.category === cat);
    if (units.length === 0) continue;

    html += `<div class="mt-3 first:mt-0">
      <h3 class="text-xs uppercase tracking-wider text-wh-muted mb-1">${cat}</h3>
      ${units
        .map((u) => {
          const magicWeapons = u.magicItems
            .filter((item) => item.type === "weapon")
            .map((item) => item.name);
          const banners = u.magicItems.filter(
            (item) => item.type === "banner" || item.type === "standard",
          );

          return `
        <div class="py-1 px-2 rounded hover:bg-wh-card text-sm">
          <div class="flex justify-between items-center">
            <div>
              <span class="text-wh-text">${unitLabel(u)}</span>
              ${u.mount ? `<span class="text-wh-muted ml-1">(${u.mount.name})</span>` : ""}
              ${roleTags(u)}
              ${magicWeapons.length > 0 ? `<span class="text-wh-accent ml-1 text-xs">${magicWeapons.join(", ")}</span>` : ""}
              ${banners.length > 0 ? `<span class="text-wh-muted ml-1 text-xs">${banners.map((b) => `${b.name} (${b.points || 0}pts)`).join(", ")}</span>` : ""}
            </div>
            <span class="text-wh-muted font-mono text-xs shrink-0 ml-2">${u.points}pts</span>
          </div>
          ${(u.detachments || []).map((d) => `<div class="text-wh-muted text-xs pl-2">${unitLabel(d)}</div>`).join("")}
        </div>
      `;
        })
        .join("")}
    </div>`;
  }

  return html;
}

function bindArmyActions() {
  document.getElementById("start-game-btn")?.addEventListener("click", () => {
    const firstTurn = getFirstTurn();
    if (!firstTurn) {
      navigate("/unit-assignment");
    } else {
      navigate(resumeGamePath());
    }
  });

  document
    .getElementById("back-to-armies-btn")
    ?.addEventListener("click", () => navigate("/"));

  document
    .getElementById("charge-odds-btn")
    ?.addEventListener("click", () => navigate("/charge-odds"));

  document
    .getElementById("dismiss-warnings-btn")
    ?.addEventListener("click", () => {
      ui.currentWarnings = [];
      renderSetupScreen();
    });
}
