import { isCharacter, joinedCharacters } from "../utils/characters.js";
import {
  getCharacterAssignments,
  saveCharacterAssignments,
  saveFormationWidth,
} from "../state.js";
import { formationOf } from "../context/formation.js";
import { troopTypeOf, rankBonus } from "../utils/ranks.js";
import { hasRule } from "../helpers.js";
import { navigate } from "../navigate.js";
import { displayUnitName } from "../utils/unit-name.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { getCasters } from "../army.js";
import { getApp, renderScreen } from "./_app.js";

/**
 * @param {import("../types").Unit} unit
 * @returns {string}
 */
function renderMagicItemNames(unit) {
  if (!unit.magicItems?.length) return "";
  const names = unit.magicItems.map((i) => i.name).join(", ");
  return `<div class="text-wh-muted text-[10px] mt-0.5">${names}</div>`;
}

/**
 * @param {import("../types").Unit} char
 * @returns {string}
 */
function renderCharTags(char) {
  return [
    char.isGeneral
      ? '<span class="text-wh-phase-combat text-[10px] font-bold ml-1">GENERAL</span>'
      : "",
    char.isBSB
      ? '<span class="text-wh-accent text-[10px] font-bold ml-1">BSB</span>'
      : "",
  ].join("");
}

/**
 * @param {import("../types").Unit} char
 * @returns {string}
 */
function renderCharCard(char) {
  return `
    <div class="p-2 rounded bg-wh-card border border-wh-border cursor-grab active:cursor-grabbing mb-2 select-none touch-none"
      draggable="true"
      data-char-id="${char.id}">
      <div class="text-sm font-semibold text-wh-text">${char.name}${renderCharTags(char)}</div>
      ${renderMagicItemNames(char)}
    </div>
  `;
}

/**
 * @param {import("../types").Unit} char
 * @returns {string}
 */
function renderAssignedChar(char) {
  return `
    <div class="flex items-center justify-between mt-1 text-xs text-wh-accent"
      data-assigned-char="${char.id}">
      <span>${char.name}${renderCharTags(char)}</span>
      <button class="remove-char-btn ml-2 text-wh-red hover:opacity-75" data-char-id="${char.id}">✕</button>
    </div>
  `;
}

const TROOP_TYPE_NAMES = {
  RI: "Regular Infantry",
  HI: "Heavy Infantry",
  MI: "Monstrous Infantry",
  LC: "Light Cavalry",
  HC: "Heavy Cavalry",
  MCa: "Monstrous Cavalry",
  WB: "War Beasts",
  LCh: "Light Chariot",
};

const CHIP = "text-[10px] rounded-full border px-1.5 py-px";
const STEP_BTN =
  "w-7 h-7 rounded bg-wh-card border border-wh-border text-wh-text leading-none hover:border-wh-accent";

/**
 * The block as dots, one per model, rank by rank: the front rank (joined
 * characters in the middle of it) bright, ranks that count marked, a rear
 * rank too short to count faded
 * @param {import("../types").Formation} f
 */
function renderFormationDots(f) {
  const rows = [];
  for (let r = 0; r < f.ranks; r++) {
    const inRank = Math.min(f.width, f.models - r * f.width);
    const counts = r < f.countingRanks;
    const label =
      r === 0 ? "front" : !counts ? "\u2013" : r <= f.max ? "+1" : "";
    const firstChar = Math.floor((inRank - f.charactersInRanks) / 2);
    const dots = Array.from({ length: inRank }, (_, i) => {
      const isChar =
        r === 0 && i >= firstChar && i < firstChar + f.charactersInRanks;
      const look = isChar
        ? "bg-wh-text rounded-full"
        : r === 0
          ? "bg-wh-accent rounded-[2px]"
          : counts
            ? "bg-wh-accent-dim rounded-[2px]"
            : "border border-wh-border rounded-[2px]";
      return `<span class="w-2 h-2 ${look}"></span>`;
    }).join("");
    rows.push(`
      <span class="text-[9px] font-mono text-right ${counts ? "text-wh-muted" : "text-wh-muted/50"}">${label}</span>
      <span class="grid gap-[2px] justify-start" style="grid-template-columns: repeat(${f.width}, 0.5rem)">${dots}</span>`);
  }
  return `<div class="grid gap-x-2 gap-y-[2px] items-center overflow-x-auto" style="grid-template-columns: auto 1fr" aria-hidden="true">${rows.join("")}</div>`;
}

/**
 * Width stepper, the block, its Rank Bonus and width suggestions
 * @param {import("../types").Unit} unit
 * @param {import("../types").Formation} f
 */
function renderFormation(unit, f) {
  const rearShort = f.ranks > f.countingRanks && f.width >= f.perRank;
  const note =
    f.width < f.perRank
      ? ` \u00B7 under ${f.perRank} wide, no ranks count`
      : rearShort
        ? " \u00B7 rear rank doesn't count"
        : "";
  // suggestions only when there's a Rank Bonus to be had
  const deepest = f.perRank;
  const canClaim = rankBonus(f.models, deepest, f).bonus > 0;
  const suggestions = !canClaim
    ? []
    : [
        { width: deepest, label: "deepest" },
        ...(f.widestAtBest !== deepest
          ? [{ width: f.widestAtBest, label: "widest at best bonus" }]
          : []),
      ];
  const hint =
    f.bonus === 0
      ? `Needs ${f.perRank * 2} models in ranks of ${f.perRank} for +1.`
      : f.casualtiesBeforeDrop === 0
        ? `The first casualty drops it to +${f.bonus - 1}.`
        : `Can lose ${f.casualtiesBeforeDrop} model${f.casualtiesBeforeDrop === 1 ? "" : "s"} before dropping to +${f.bonus - 1}.`;
  return `
    <div class="mt-2 space-y-1.5">
      <div class="flex items-center gap-2 text-xs text-wh-muted">
        Models wide
        <button type="button" class="${STEP_BTN}" data-width-unit="${unit.id}" data-delta="-1" aria-label="Narrower">\u2212</button>
        <span class="font-mono text-wh-text w-6 text-center" data-formation-width>${f.width}</span>
        <button type="button" class="${STEP_BTN}" data-width-unit="${unit.id}" data-delta="1" aria-label="Wider">+</button>
      </div>
      ${renderFormationDots(f)}
      <div class="text-xs font-mono text-wh-muted" data-formation-summary>${f.width} wide \u00D7 ${f.ranks} rank${f.ranks === 1 ? "" : "s"}${note} \u00B7 <span class="text-wh-phase-combat font-semibold">Rank Bonus +${f.bonus}</span> (max +${f.max})</div>
      <div class="flex gap-1.5 flex-wrap">
        ${suggestions
          .map(
            (s) =>
              `<button type="button" class="text-[11px] font-mono rounded border px-2 py-0.5 ${s.width === f.width ? "border-wh-accent text-wh-accent" : "border-wh-border text-wh-text hover:border-wh-accent"}" data-set-width="${s.width}" data-unit="${unit.id}" aria-pressed="${s.width === f.width}">${s.width} wide \u00B7 ${s.label}</button>`,
          )
          .join("")}
      </div>
      <div class="text-[11px] text-wh-muted border-l-2 border-wh-accent-dim pl-2">${hint}</div>
    </div>`;
}

/**
 * Troop type and the rules ranks affect
 * @param {import("../types").Unit} unit
 */
function renderRankChips(unit) {
  const type = TROOP_TYPE_NAMES[troopTypeOf(unit)];
  return [
    type
      ? `<span class="${CHIP} border-wh-border text-wh-muted">${type}</span>`
      : "",
    ...["Horde", "Warband"]
      .filter((rule) => hasRule(unit, rule.toLowerCase()))
      .map(
        (rule) =>
          `<span class="${CHIP} border-wh-accent/40 text-wh-accent">${rule}</span>`,
      ),
  ].join("");
}

/**
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} assignedChars
 * @returns {string}
 */
function renderUnitCard(unit, assignedChars) {
  const formation = formationOf(unit, assignedChars, { atStart: true });
  return `
    <div class="p-2 rounded border border-wh-border bg-wh-surface mb-2 unit-drop-zone"
      data-unit-id="${unit.id}">
      <div class="flex items-center gap-1.5 flex-wrap">
        <span class="text-sm font-semibold text-wh-text">${displayUnitName(unit.name, unit.strength)}</span>
        ${formation ? renderRankChips(unit) : ""}
      </div>
      ${renderMagicItemNames(unit)}
      ${formation ? renderFormation(unit, formation) : ""}
      <div class="assigned-chars min-h-[8px]">
        ${assignedChars.map(renderAssignedChar).join("")}
      </div>
    </div>
  `;
}

/**
 * @param {import("../types").Army} army
 */
export function renderUnitAssignmentScreen(army) {
  renderScreen(() => {
    const { isJoined, joinedTo } = joinedCharacters(army);

    const characters = army.units.filter(isCharacter);
    const regularUnits = army.units.filter((u) => !isCharacter(u));
    const unassignedChars = characters.filter((c) => !isJoined(c.id));

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderSetupHeader(army, "characters")}
        <main class="flex-1 p-4 max-w-4xl mx-auto w-full">
          <div class="mb-4">
            <h2 class="text-2xl font-bold text-wh-text">Formations</h2>
            <p class="text-xs text-wh-muted mt-0.5">How wide each unit is deployed, for its Rank Bonus, and which characters join it (hold to drag on mobile).</p>
          </div>
          <div class="flex gap-4">
            <div class="w-1/3 shrink-0">
              <h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">Characters</h3>
              <div id="char-pool"
                class="min-h-12 rounded border border-dashed border-wh-border p-2"
                data-pool="true">
                ${unassignedChars.map(renderCharCard).join("")}
              </div>
            </div>
            <div class="flex-1">
              <h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">Units</h3>
              <div id="units-list">
                ${regularUnits
                  .map((unit) => renderUnitCard(unit, joinedTo(unit.id)))
                  .join("")}
              </div>
            </div>
          </div>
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

    bindDragDrop(army);
    bindSetupHeaderEvents();

    document.getElementById("prev-btn").addEventListener("click", () => {
      if (getCasters(army).length > 0) {
        navigate("/spell-selection");
      } else {
        navigate("/");
      }
    });

    document.getElementById("next-btn").addEventListener("click", () => {
      navigate("/scenario-setup");
    });
  });
}

/**
 * @param {import("../types").Army} army
 */
function bindDragDrop(army) {
  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-char-id][draggable]")
  ).forEach((el) => {
    el.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", el.dataset.charId);
      el.classList.add("opacity-50");
    });
    el.addEventListener("dragend", () => {
      el.classList.remove("opacity-50");
    });
  });

  /** @type {HTMLElement[]} */
  const dropTargets = [
    .../** @type {NodeListOf<HTMLElement>} */ (
      document.querySelectorAll(".unit-drop-zone")
    ),
    document.getElementById("char-pool"),
  ];

  for (const zone of dropTargets) {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.style.borderColor = "var(--color-wh-accent)";
      zone.style.backgroundColor =
        "color-mix(in srgb, var(--color-wh-accent) 12%, transparent)";
    });
    zone.addEventListener("dragleave", (e) => {
      if (!zone.contains(/** @type {Node | null} */ (e.relatedTarget))) {
        zone.style.borderColor = "";
        zone.style.backgroundColor = "";
      }
    });
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.style.borderColor = "";
      zone.style.backgroundColor = "";
      const charId = e.dataTransfer.getData("text/plain");
      if (!charId) return;
      const assignments = getCharacterAssignments();
      const unitId = zone.dataset.unitId || null;
      if (unitId) {
        assignments[charId] = unitId;
      } else {
        delete assignments[charId];
      }
      saveCharacterAssignments(assignments);
      renderUnitAssignmentScreen(army);
    });
  }

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-width-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const unit = army.units.find((u) => u.id === btn.dataset.widthUnit);
      const f = unit && formationOf(unit, [], { atStart: true });
      if (!f) return;
      const width = f.width + Number(btn.dataset.delta);
      if (width < 1 || width > f.startModels) return; // one rank at most
      saveFormationWidth(unit.id, width);
      renderUnitAssignmentScreen(army);
    });
  });

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-set-width]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveFormationWidth(btn.dataset.unit, Number(btn.dataset.setWidth));
      renderUnitAssignmentScreen(army);
    });
  });

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll(".remove-char-btn")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const assignments = getCharacterAssignments();
      delete assignments[btn.dataset.charId];
      saveCharacterAssignments(assignments);
      renderUnitAssignmentScreen(army);
    });
  });
}
