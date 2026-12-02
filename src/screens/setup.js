import { WHATS_NEW, WHATS_NEW_FIXES } from "../data/whats-new.js";
import { resumeGamePath } from "../resume.js";
import { version } from "../../package.json";
import {
  importArmy,
  convertArmyFile,
  loadStoredArmy,
  getCasters,
} from "../army.js";
import { unitLabel } from "../utils/unit-name.js";
import {
  clearArmy,
  saveSpellSelections,
  resetGame,
  getFirstTurn,
  getSupplementVersion,
  saveSupplementVersion,
} from "../state.js";
import {
  supplementVersions,
  findSupplementVersion,
} from "../data/supplements/index.js";

import { formatSlug } from "../helpers.js";
import { navigate } from "../navigate.js";
import { validateArmy } from "../army-validation.js";
import { getApp, renderScreen } from "./_app.js";
import { roleTags } from "../utils/roles.js";
import { byId, dataOf } from "../dom.js";

/** @type {import("../types").ArmyWarning[]} */
let currentWarnings = [];

/**
 * @param {import("../types").ArmyWarning[]} w
 */
export function setCurrentWarnings(w) {
  currentWarnings = w;
}

export function renderSetupScreen() {
  renderScreen(() => {
    const army = loadStoredArmy();
    const wasRecovered = sessionStorage.getItem("tow-recovered");
    sessionStorage.removeItem("tow-recovered");

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        <header class="bg-wh-surface p-4 border-b border-wh-border">
          <div class="flex justify-between items-center max-w-2xl mx-auto">
            <h1 class="text-xl font-bold text-wh-accent text-left whitespace-nowrap">Turner Overdrive</h1>
            <div class="flex items-center gap-2">
              <button id="about-btn" class="px-3 py-1.5 rounded-lg border border-wh-border text-sm text-wh-muted hover:border-wh-accent hover:text-wh-accent transition-colors">About</button>
            </div>
          </div>
        </header>
  
        <main class="flex-1 p-4 max-w-2xl mx-auto w-full">
          ${wasRecovered ? `<p class="text-wh-red text-sm text-center mt-4 mb-2">Your saved army couldn't be loaded and has been cleared. Please re-upload your army.</p>` : ""}
          ${renderWhatsNew()}
          ${army ? renderArmySummary(army, currentWarnings) : renderUploadSection()}
        </main>
      </div>
  
    `;

    if (army) {
      bindArmyActions();
    } else {
      bindUpload();
    }

    document.getElementById("about-btn")?.addEventListener("click", () => {
      navigate("/about");
    });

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
  const majorMinor = version.split(".").slice(0, 2).join(".");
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
        <span class="text-sm font-semibold text-wh-accent">&#9733; What's New — v${majorMinor}</span>
        <span class="text-wh-muted text-xs group-open:hidden">Show</span>
        <span class="text-wh-muted text-xs hidden group-open:inline">Hide</span>
      </summary>
      <div class="mt-2 px-3 pb-3 space-y-2 text-sm text-wh-muted border border-wh-border border-t-0 rounded-b-lg bg-wh-surface">
        ${notes.join("")}
      </div>
    </details>
  `;
}

function renderUploadSection() {
  return `
    <div class="mt-8">
      <p class="text-base text-wh-muted text-center mb-4">Phase-by-phase rules companion for Warhammer: The Old World.<br />Import your army list to get started.</p>
      <div id="drop-zone"
        class="border-2 border-dashed border-wh-border rounded-xl p-12 text-center
               hover:border-wh-accent transition-colors cursor-pointer">
        <div class="text-4xl mb-4">&#128193;</div>
        <p class="text-lg mb-2">Drop your army file here</p>
        <p class="text-wh-muted text-sm mb-2"><span class="text-wh-accent font-mono">.owb.json</span> from Old World Builder, or <span class="text-wh-accent font-mono">.bb.json</span> from Battle Builder</p>
        <p class="text-wh-muted text-sm mb-4">or click to browse</p>
        <input type="file" id="file-input" accept=".json,.owb" class="hidden" />
        <button id="browse-btn"
          class="bg-wh-accent text-wh-bg px-6 py-2 rounded-lg font-semibold hover:bg-wh-accent-dim transition-colors">
          Choose File
        </button>
      </div>
      <p id="upload-error" class="text-wh-red text-sm mt-2 hidden"></p>

      <div class="mt-8 p-4 bg-wh-surface rounded-lg border border-wh-border">
        <h3 class="font-semibold text-wh-accent mb-2">How to get your army file</h3>
        <p class="text-xs text-wh-muted mb-2 font-semibold uppercase tracking-wide">Old World Builder</p>
        <ol class="text-sm text-wh-muted space-y-1 list-decimal list-inside">
          <li>Go to <a href="https://old-world-builder.com" target="_blank" rel="noopener noreferrer" class="text-wh-accent hover:underline">Old World Builder</a> (old-world-builder.com)</li>
          <li>Create or open your army list</li>
          <li>Export as <span class="font-mono text-wh-text">.owb.json</span></li>
          <li>Upload the file here</li>
        </ol>
        <p class="text-xs text-wh-muted mt-3 mb-2 font-semibold uppercase tracking-wide">Battle Builder</p>
        <ol class="text-sm text-wh-muted space-y-1 list-decimal list-inside">
          <li>Go to <a href="https://oldworldrankings.com/builder/" target="_blank" rel="noopener noreferrer" class="text-wh-accent hover:underline">Battle Builder</a> (oldworldrankings.com/builder)</li>
          <li>Open your army list and export it as <span class="font-mono text-wh-text">.bb.json</span></li>
          <li>Upload the file here</li>
        </ol>
      </div>

      <p class="mt-4 text-center">
        <a href="https://github.com/gwildar/turner-overdrive/issues" target="_blank" rel="noopener noreferrer"
          class="text-xs text-wh-accent hover:underline">Report an issue or missing rules &rarr;</a>
      </p>
    </div>
  `;
}

/**
 * @param {import("../types").ArmyWarning[]} warnings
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
        <div class="font-semibold text-sm text-amber-200">${name}</div>
        ${messages.map((m) => `<div class="text-sm text-wh-muted ml-2">• ${m}</div>`).join("")}
      </div>`,
    )
    .join("");
  const count = warnings.length;
  return `
    <div id="validation-warnings" class="mb-4 p-3 rounded-lg border border-amber-400/40 bg-amber-400/10">
      <div class="flex justify-between items-start">
        <span class="text-amber-400 text-sm font-semibold">&#9888; ${count} warning${count !== 1 ? "s" : ""} — check before playing</span>
        <button id="dismiss-warnings-btn" class="text-wh-muted hover:text-wh-text transition-colors text-sm ml-3 leading-none">&#215;</button>
      </div>
      <div class="mt-2">${unitHtml}</div>
    </div>`;
}

/**
 * @param {import("../types").Army} army
 * @param {import("../types").ArmyWarning[]} [warnings]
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
          <button id="replace-army-btn"
            class="bg-wh-card text-wh-muted px-4 py-3 rounded-lg border border-wh-border
                   hover:text-wh-text hover:border-wh-accent transition-colors">
            Replace
          </button>
        </div>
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

function bindUpload() {
  const dropZone = byId("drop-zone");
  const fileInput = /** @type {HTMLInputElement} */ (byId("file-input"));
  const browseBtn = byId("browse-btn");
  const errorEl = byId("upload-error");

  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fileInput.click();
  });
  dropZone.addEventListener("click", () => fileInput.click());

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("border-wh-accent", "bg-wh-card");
  });
  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("border-wh-accent", "bg-wh-card");
  });
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("border-wh-accent", "bg-wh-card");
    const file = e.dataTransfer?.files[0];
    if (file) handleFile(file, errorEl);
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) handleFile(file, errorEl);
  });
}

/**
 * @param {File} file
 * @param {HTMLElement} errorEl
 */
function handleFile(file, errorEl) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const original = JSON.parse(String(reader.result));
      const json = await convertArmyFile(original);
      const army = importArmy(json, original);
      currentWarnings = validateArmy(json, army);
      const casters = getCasters(army);
      /** @type {import("../types").SpellSelections} */
      const selections = {};
      for (const c of casters) {
        selections[c.id] = {};
      }
      saveSpellSelections(selections);
      resetGame();
      renderSetupScreen();
    } catch (err) {
      errorEl.textContent = `Failed to parse file: ${err instanceof Error ? err.message : String(err)}`;
      errorEl.classList.remove("hidden");
    }
  };
  reader.readAsText(file);
}

function bindArmyActions() {
  document.getElementById("start-game-btn")?.addEventListener("click", () => {
    const firstTurn = getFirstTurn();
    if (!firstTurn) {
      const army = loadStoredArmy();
      const casters = army ? getCasters(army) : [];
      navigate(casters.length > 0 ? "/spell-selection" : "/unit-assignment");
    } else {
      navigate(resumeGamePath());
    }
  });

  document.getElementById("replace-army-btn")?.addEventListener("click", () => {
    clearArmy();
    currentWarnings = [];
    renderSetupScreen();
  });

  document
    .getElementById("dismiss-warnings-btn")
    ?.addEventListener("click", () => {
      currentWarnings = [];
      renderSetupScreen();
    });
}
