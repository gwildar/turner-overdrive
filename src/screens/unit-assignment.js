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
    <div class="p-2 rounded bg-wh-card border border-wh-border" data-char-id="${char.id}">
      <div class="text-sm font-semibold text-wh-text">${char.name}${renderCharTags(char)}</div>
      ${renderMagicItemNames(char)}
    </div>
  `;
}

/**
 * "+ Add character" on a unit: characters on their own, then those with
 * another unit (choosing one moves it here)
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} characters - all the army's characters
 * @param {(charId: string) => import("../types").Unit | null} unitOf - the
 *   unit a character has joined
 */
function renderAddCharacter(unit, characters, unitOf) {
  const alone = characters.filter((c) => !unitOf(c.id));
  const elsewhere = characters.filter(
    (c) => unitOf(c.id) && unitOf(c.id).id !== unit.id,
  );
  if (alone.length + elsewhere.length === 0) return "";
  const option = (c, where = "") =>
    `<option value="${c.id}">${c.name}${c.isGeneral ? " (General)" : ""}${c.isBSB ? " (BSB)" : ""}${where}</option>`;
  return `
    <label class="sr-only" for="add-char-${unit.id}">Add a character to ${unit.name}</label>
    <select id="add-char-${unit.id}" data-add-char-to="${unit.id}"
      class="mt-1.5 w-full text-xs rounded border border-wh-border bg-wh-card text-wh-accent px-2 py-1.5">
      <option value="">+ Add character</option>
      ${alone.map((c) => option(c)).join("")}
      ${
        elsewhere.length
          ? `<optgroup label="Move from another unit">${elsewhere
              .map((c) => option(c, ` \u2014 with ${unitOf(c.id).name}`))
              .join("")}</optgroup>`
          : ""
      }
    </select>`;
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
 * @param {string} addCharacter - the unit's "+ Add character" control
 * @returns {string}
 */
function renderUnitCard(unit, assignedChars, addCharacter) {
  const formation = formationOf(unit, assignedChars, { atStart: true });
  return `
    <div class="p-2 rounded border border-wh-border bg-wh-surface mb-2 unit-card"
      data-unit-id="${unit.id}">
      <div class="flex items-center gap-1.5 flex-wrap">
        <span class="text-sm font-semibold text-wh-text">${displayUnitName(unit.name, unit.strength)}</span>
        ${formation ? renderRankChips(unit) : ""}
      </div>
      ${renderMagicItemNames(unit)}
      <div class="assigned-chars">
        ${assignedChars.map(renderAssignedChar).join("")}
      </div>
      ${addCharacter}
      ${formation ? renderFormation(unit, formation) : ""}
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
    const assignments = getCharacterAssignments();
    /** @param {string} charId */
    const unitOf = (charId) =>
      regularUnits.find((u) => u.id === assignments[charId]) ?? null;

    getApp().innerHTML = `
      <div class="min-h-dvh flex flex-col">
        ${renderSetupHeader(army, "characters")}
        <main class="flex-1 p-4 max-w-2xl mx-auto w-full">
          <div class="mb-4">
            <h2 class="text-2xl font-bold text-wh-text">Formations</h2>
            <p class="text-xs text-wh-muted mt-0.5">How wide each unit is deployed, for its Rank Bonus, and which characters join it.</p>
          </div>
          ${
            unassignedChars.length
              ? `<h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">Characters on their own</h3>
          <div id="solo-chars" class="grid gap-2 mb-4">
            ${unassignedChars.map(renderCharCard).join("")}
          </div>`
              : ""
          }
          <h3 class="text-xs font-bold text-wh-muted mb-2 uppercase tracking-wide">Units</h3>
          <div id="units-list">
            ${regularUnits
              .map((unit) =>
                renderUnitCard(
                  unit,
                  joinedTo(unit.id),
                  renderAddCharacter(unit, characters, unitOf),
                ),
              )
              .join("")}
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

    bindFormationsScreen(army);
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
 * Adding and removing characters, and unit widths
 * @param {import("../types").Army} army
 */
function bindFormationsScreen(army) {
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("[data-add-char-to]")
  ).forEach((select) => {
    select.addEventListener("change", () => {
      if (!select.value) return;
      saveCharacterAssignments({
        ...getCharacterAssignments(),
        [select.value]: select.dataset.addCharTo,
      });
      renderUnitAssignmentScreen(army);
    });
  });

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
