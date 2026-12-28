import { LORES, getSpellTypeLabel } from "../data/spells.js";
import {
  getSpellSelections,
  saveSpellSelections,
  saveChosenLores,
  getRuses,
  saveRuse,
} from "../state.js";
import { RUSES } from "../data/magic-items/ruses.js";
import { boughtRuse } from "../parsers/ruses.js";
import { control } from "../widgets/blocks.js";
import { loreChoice, pickLore } from "../magic/rules/lore-choice.js";
import { isSignature, mayPick } from "../magic/rules/spell-picks.js";
import { wizardryLine } from "../magic/views/wizardry.js";
import { dataOf } from "../dom.js";

/**
 * A caster's Level of Wizardry line (casting bonus), if any
 * @param {import("../types").Unit} caster
 */
function wizardryBlock(caster) {
  const line = wizardryLine(caster);
  return line ? `<div class="-mt-1 mb-2">${line}</div>` : "";
}

/** A ruse's name, without what tells it from an item */
const ruseName = (/** @type {{ name: string }} */ { name }) =>
  name.replace("Ruse: ", "");

/**
 * A Wizard's Sorcerous Ruse, rolled just before its spells: on every
 * Wizard, as an Old World Builder list can't say it bought one
 * @param {import("../types").Unit} caster
 */
function ruseBlock(caster) {
  if (!caster.wizardLevel) return "";
  const roll = getRuses()[caster.id] ?? 0;
  const ruse = RUSES[roll - 1];
  const none = boughtRuse(caster) ? "Roll a D6" : "None";
  return `
      <div class="mb-3 text-xs text-wh-muted">
        <span class="mr-2">Sorcerous Ruse</span>${control({
          label: `${caster.name}: Sorcerous Ruse`,
          face: ruse ? `${roll} ${ruseName(ruse)}` : none,
          data: { ruse: "" },
          pressed: Boolean(ruse),
          look: "on",
          options: [
            { value: "0", label: none },
            ...RUSES.map((r, i) => ({
              value: `${i + 1}`,
              label: `${i + 1} ${ruseName(r)}`,
              selected: i + 1 === roll,
            })),
          ],
        })}
        ${ruse ? `<p class="mt-1.5">${ruse.effect}</p>` : ""}
      </div>`;
}

/**
 * "2 / 3 spells" by a caster's name: red when over its limit (a saved
 * selection from before the limit)
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function counterHtml(caster, unitSelections) {
  const limit = caster.spellSelectionMode?.spellLimit;
  if (!limit) return "";
  const count = Object.values(unitSelections).filter(Boolean).length;
  return `<span class="spell-count text-xs ml-auto ${count > limit ? "text-wh-red" : "text-wh-muted"}" data-unit-id="${caster.id}" data-limit="${limit}">${count} / ${limit} spells</span>`;
}

/**
 * "1 / 1 signature spells (S)" above a caster's spells, when more are on
 * offer than it may know; red when over, as its spell count is
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 * @param {string[]} lores - those shown
 */
function signatureCounterHtml(caster, unitSelections, lores) {
  const limit = caster.spellSelectionMode?.signatureLimit;
  const offered = lores
    .flatMap((l) => LORES[l].spells)
    .filter((s) => s.num === "S").length;
  if (limit == null || offered <= limit) return "";
  const count = Object.entries(unitSelections).filter(
    ([key, on]) => on && isSignature(key),
  ).length;
  return `<p class="signature-count text-xs mb-2 ${count > limit ? "text-wh-red" : "text-wh-muted"}" data-limit="${limit}">${count} / ${limit} signature spells (S)</p>`;
}

/**
 * A badge by a caster's name, as its item says (Lore Familiar)
 * @param {string | null | undefined} badge
 */
const badgeHtml = (badge) =>
  badge
    ? `<span class="text-xs bg-wh-purple/20 text-wh-purple px-1.5 py-0.5 rounded">${badge}</span>`
    : "";

/**
 * A caster's section: its name (with its badge and spell count when it
 * chooses spells), its wizardry, then what it chooses from
 * @param {object} p
 * @param {import("../types").Unit} p.caster
 * @param {string | null} [p.badge] - why it chooses as it does
 * @param {Record<string, boolean>} [p.unitSelections] - none: nothing to choose
 * @param {string} p.body
 */
function casterSection({ caster, badge, unitSelections, body }) {
  return `
    <div class="mb-6 last:mb-0 pb-4 border-b border-wh-border last:border-0" data-caster="${caster.id}">
      <div class="flex items-center gap-2 mb-2">
        <span class="font-semibold text-wh-text">${caster.name}</span>
        ${unitSelections ? badgeHtml(badge) + counterHtml(caster, unitSelections) : ""}
      </div>
${wizardryBlock(caster)}${ruseBlock(caster)}
      ${body}
    </div>
  `;
}

/**
 * @param {import("../types").Unit[]} casters
 * @returns {string}
 */
export function renderSpellSelection(casters) {
  const selections = getSpellSelections();
  return `
    <div class="bg-wh-surface rounded-lg border border-wh-border p-4">
      <h3 class="text-sm font-bold text-wh-purple mb-3">Wizards</h3>

      ${casters.map((caster) => renderCaster(caster, selections[caster.id] || {})).join("")}
    </div>
  `;
}

/**
 * A caster's section: bound spells only (nothing to choose), or the spells of
 * the lores it chose
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function renderCaster(caster, unitSelections) {
  if (caster.lores.length > 0 && caster.lores.every((l) => LORES[l]?.bound))
    return renderBoundCaster(caster);
  return renderLoreCaster(caster, unitSelections);
}

/**
 * A caster with only bound spells: always available, nothing to choose
 * @param {import("../types").Unit} caster
 */
function renderBoundCaster(caster) {
  const boundSpells = caster.lores.flatMap((l) => LORES[l]?.spells || []);
  return casterSection({
    caster,
    body: `<p class="text-xs text-wh-muted mb-2">Bound Spells — always available, no selection required.</p>
      <div class="space-y-1">
        ${boundSpells
          .map(
            (s) => `
          <div class="flex justify-between text-xs text-wh-muted py-0.5">
            <span>${s.name}</span>
            <span class="font-mono">${s.cv}</span>
          </div>`,
          )
          .join("")}
      </div>`,
  });
}

/**
 * A caster who chooses spells: its army's signature spells, then its lore's
 * (asked for if the list doesn't name it)
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function renderLoreCaster(caster, unitSelections) {
  const mode = caster.spellSelectionMode;
  const choice = loreChoice(caster);
  const pick = { unitId: caster.id, unitSelections };
  // a caster who chooses freely, or knows a set number, isn't offered its
  // army's, only those an item names
  const ownLores =
    mode?.canChoose || mode?.wizardingHat || mode?.maxSpells != null
      ? []
      : caster.factionLores.filter((l) => LORES[l]);
  const armyLores = [
    ...new Set([...ownLores, ...(mode?.signatureLores ?? [])]),
  ];
  const body = [
    signatureCounterHtml(caster, unitSelections, [
      ...armyLores,
      ...choice.chosen,
    ]),
    mode?.note ? `<p class="text-xs text-wh-muted mb-2">${mode.note}</p>` : "",
    ...armyLores.map((l) =>
      loreBlock(
        l,
        LORES[l].spells.filter((s) => s.num === "S"),
        pick,
      ),
    ),
    choice.count > 0 && choice.options.length > choice.count
      ? lorePicker(choice)
      : "",
    mode?.wizardingHat && choice.chosen.length
      ? `<p class="text-xs text-wh-muted mb-2">Pick the spell you rolled, or the signature spell instead (one only).</p>`
      : "",
    ...choice.chosen.map((l) =>
      loreBlock(l, LORES[l].spells, pick, mode?.wizardingHat),
    ),
    choice.options.length === 0
      ? `<p class="text-xs text-wh-muted">No spells available.</p>`
      : "",
  ].join("");
  return casterSection({ caster, badge: mode?.badge, unitSelections, body });
}

/**
 * The lores to choose from: open until enough are chosen, then behind Change
 * @param {import("../magic/rules/lore-choice.js").LoreChoice} choice
 */
function lorePicker({ options, count, chosen }) {
  const done = chosen.length === count;
  const button = (/** @type {string} */ lore) => {
    const on = chosen.includes(lore);
    return `<button type="button" data-lore-pick="${lore}" aria-pressed="${on}" class="px-3 min-h-11 rounded border text-sm ${on ? "border-wh-purple bg-wh-purple/20 text-wh-text" : "border-wh-border bg-wh-card text-wh-text"}">${LORES[lore].name}</button>`;
  };
  return `
    ${
      done
        ? `<button type="button" data-lore-change aria-expanded="false" class="float-right px-2 min-h-11 -my-3 text-sm text-wh-accent">Change</button>`
        : ""
    }
    <div data-lore-picker class="mb-3 ${done ? "hidden" : ""}">
      <p class="text-sm text-wh-text mb-2">${count > 1 ? `Which ${count} lores did you choose?` : "Which lore did you choose?"}</p>
      <div class="flex flex-wrap gap-2">${options.map(button).join("")}</div>
    </div>`;
}

/**
 * A lore's spells under its name
 * @param {string} loreKey
 * @param {import("../data/types").Spell[]} spells
 * @param {{ unitId: string, unitSelections: Record<string, boolean> }} pick
 * @param {boolean} [hatPick] - the one spell a Wizarding Hat allows
 */
function loreBlock(loreKey, spells, pick, hatPick) {
  if (spells.length === 0) return "";
  return `
    <div class="mb-3">
      <div class="text-sm text-wh-purple mb-1">${LORES[loreKey].name}</div>
      <div class="space-y-1">
        ${spells.map((spell) => renderSpellCheckbox(loreKey, spell, pick, hatPick)).join("")}
      </div>
    </div>`;
}

/** A spell's row: faded while the limit disables it (signature spells too) */
const SPELL_LABEL =
  "flex items-center gap-2 py-1 px-2 rounded hover:bg-wh-card text-sm cursor-pointer has-disabled:opacity-40 has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent";
const SPELL_BOX = "spell-checkbox accent-wh-purple disabled:cursor-not-allowed";

/**
 * A spell's row: its checkbox, number (or S for a signature spell), name,
 * type and casting value
 * @param {object} p
 * @param {string} p.unitId
 * @param {string} p.spellKey
 * @param {string | number} p.mark
 * @param {import("../data/types").Spell} p.spell
 * @param {string[]} p.flags - the checkbox's attributes: checked…
 */
function spellRow({ unitId, spellKey, mark, spell, flags }) {
  return `
    <label class="${SPELL_LABEL}">
      <input type="checkbox" class="${SPELL_BOX}"
        data-unit-id="${unitId}" data-spell-key="${spellKey}"
        ${flags.filter(Boolean).join(" ")} />
      <span class="font-mono text-xs text-wh-muted w-4">${mark}</span>
      <span class="text-wh-text flex-1">${spell.name}</span>
      <span class="spell-type-${spell.type} text-xs">${getSpellTypeLabel(spell.type)}</span>
      <span class="text-wh-accent font-mono text-xs">${spell.cv}</span>
    </label>
  `;
}

/**
 * A spell's checkbox
 * @param {string} loreKey
 * @param {import("../data/types").Spell} spell
 * @param {{ unitId: string, unitSelections: Record<string, boolean> }} pick
 *   - the caster, and the spells it has picked
 * @param {boolean} [hatPick] - the one spell a Wizarding Hat allows
 */
function renderSpellCheckbox(
  loreKey,
  spell,
  { unitId, unitSelections },
  hatPick = false,
) {
  const spellKey = `${loreKey}:${spell.num}:${spell.name}`;
  const isChecked = unitSelections[spellKey];

  return spellRow({
    unitId,
    spellKey,
    mark: spell.num,
    spell,
    flags: [hatPick ? "data-hat-pick" : "", isChecked ? "checked" : ""],
  });
}

/**
 * Makes the lores a caster's own: saved, and the spells of its other lores
 * unticked once it has chosen enough (until then they may yet be tapped)
 * @param {import("../types").Unit} caster
 * @param {string[]} lores
 */
function chooseLores(caster, lores) {
  caster.chosenLores = lores;
  caster.activeLore = lores[0] ?? null;
  saveChosenLores(caster.id, lores);
  const { options, count, chosen } = loreChoice(caster);
  if (chosen.length < count) return;
  const dropped = options.filter((l) => !chosen.includes(l));
  const selections = getSpellSelections();
  selections[caster.id] = Object.fromEntries(
    Object.entries(selections[caster.id] ?? {}).filter(
      ([key]) => !dropped.includes(key.split(":")[0]),
    ),
  );
  saveSpellSelections(selections);
}

/**
 * @param {import("../types").Army} army
 */
export function bindSpellSelectors(army) {
  document
    .querySelectorAll("[data-caster]")
    .forEach((section) =>
      bindCaster(/** @type {HTMLElement} */ (section), army),
    );
  refreshSpellLimits(army);
}

/**
 * A caster's section: its ruse and lores, then its spells. Changing
 * its ruse or a lore draws it again
 * @param {HTMLElement} section
 * @param {import("../types").Army} army
 */
function bindCaster(section, army) {
  const caster = army.units.find((u) => u.id === dataOf(section, "caster"));
  const change = section.querySelector("[data-lore-change]");
  change?.addEventListener("click", () => {
    const closed = section
      .querySelector("[data-lore-picker]")
      ?.classList.toggle("hidden");
    change.setAttribute("aria-expanded", String(!closed));
  });
  section.querySelectorAll("[data-lore-pick]").forEach((button) =>
    button.addEventListener("click", () => {
      if (!caster) return;
      const lore = dataOf(/** @type {HTMLElement} */ (button), "lorePick");
      chooseLores(caster, pickLore(loreChoice(caster), lore));
      redrawCaster(section, caster, army);
    }),
  );
  section.querySelector("[data-ruse]")?.addEventListener("change", (e) => {
    if (!caster) return;
    const { value } = /** @type {HTMLSelectElement} */ (e.target);
    saveRuse(caster.id, Number(value));
    redrawCaster(section, caster, army);
  });
  bindSpellCheckboxes(section, army);
}

/**
 * @param {HTMLElement} section - the caster's
 * @param {import("../types").Unit} caster
 * @param {import("../types").Army} army
 */
function redrawCaster(section, caster, army) {
  const frame = document.createElement("template");
  frame.innerHTML = renderCaster(
    caster,
    getSpellSelections()[caster.id] ?? {},
  ).trim();
  const next = /** @type {HTMLElement} */ (frame.content.firstElementChild);
  section.replaceWith(next);
  bindCaster(next, army);
  refreshSpellLimits(army);
}

/**
 * A counter brought up to date with the boxes it counts
 * @param {HTMLElement | null} counter
 * @param {HTMLInputElement[]} boxes
 * @returns {boolean} whether it's full (never, without one)
 */
function updateCounter(counter, boxes) {
  if (!counter) return false;
  const limit = Number(counter.dataset.limit);
  const count = boxes.filter((b) => b.checked).length;
  counter.textContent = (counter.textContent ?? "").replace(/^\d+/, `${count}`);
  counter.classList.toggle("text-wh-red", count > limit);
  counter.classList.toggle("text-wh-muted", count <= limit);
  return count >= limit;
}

/**
 * Update every caster's counters, and disable the unticked boxes of a caster
 * at its limit, its signature spells at theirs, or those an item's limits
 * rule out (a Wizarding Hat's boxes stay: picking one replaces the other)
 * @param {import("../types").Army} army
 */
function refreshSpellLimits(army) {
  document.querySelectorAll("[data-caster]").forEach((section) => {
    const boxes = /** @type {HTMLInputElement[]} */ ([
      ...section.querySelectorAll(".spell-checkbox"),
    ]);
    const signatures = boxes.filter((b) => isSignature(dataOf(b, "spellKey")));
    const full = updateCounter(section.querySelector(".spell-count"), boxes);
    const signaturesFull = updateCounter(
      section.querySelector(".signature-count"),
      signatures,
    );
    const id = dataOf(/** @type {HTMLElement} */ (section), "caster");
    const caster = army.units.find((u) => u.id === id);
    const picks = boxes
      .filter((b) => b.checked)
      .map((b) => dataOf(b, "spellKey"));
    for (const b of boxes)
      b.disabled =
        !b.checked &&
        !b.hasAttribute("data-hat-pick") &&
        (full ||
          (signaturesFull && signatures.includes(b)) ||
          (caster != null && !mayPick(caster, picks, dataOf(b, "spellKey"))));
  });
}

/**
 * @param {HTMLElement} section - a caster's
 * @param {import("../types").Army} army
 */
function bindSpellCheckboxes(section, army) {
  /** @type {NodeListOf<HTMLInputElement>} */ (
    section.querySelectorAll(".spell-checkbox")
  ).forEach((cb) => {
    cb.addEventListener("change", () => {
      const unitId = dataOf(cb, "unitId");
      const spellKey = dataOf(cb, "spellKey");
      const selections = getSpellSelections();
      if (!selections[unitId]) selections[unitId] = {};
      // a Wizarding Hat knows one spell: picking another replaces it
      if (cb.checked && cb.hasAttribute("data-hat-pick"))
        document
          .querySelectorAll(`input[data-hat-pick][data-unit-id="${unitId}"]`)
          .forEach((other) => {
            if (other === cb) return;
            /** @type {HTMLInputElement} */ (other).checked = false;
            selections[unitId][
              dataOf(/** @type {HTMLElement} */ (other), "spellKey")
            ] = false;
          });
      selections[unitId][spellKey] = cb.checked;
      saveSpellSelections(selections);
      refreshSpellLimits(army);
    });
  });
}
