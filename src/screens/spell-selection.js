import { LORES, getSpellTypeLabel } from "../data/spells.js";
import {
  getSpellSelections,
  saveSpellSelections,
  saveActiveLore,
} from "../state.js";
import { formatSlug } from "../helpers.js";
import { wizardryLine } from "../utils/wizardry.js";
import { dataOf } from "../dom.js";

/**
 * A caster's Level of Wizardry line (casting bonus, Channelling), if any
 * @param {import("../types").Unit} caster
 */
function wizardryBlock(caster) {
  const line = wizardryLine(caster, { channelling: true });
  return line ? `<div class="-mt-1 mb-2">${line}</div>` : "";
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
  return `<span class="spell-count text-xs ml-auto ${count > limit ? "text-red-500" : "text-wh-muted"}" data-unit-id="${caster.id}" data-limit="${limit}">${count} / ${limit} spells</span>`;
}

/**
 * A badge by a caster's name: Lore Familiar, Arcane Familiar
 * @param {string} badge
 */
const badgeHtml = (badge) =>
  badge
    ? `<span class="text-xs bg-wh-purple/20 text-wh-purple px-1.5 py-0.5 rounded">${badge}</span>`
    : "";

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
 * A caster's section: bound spells only (nothing to choose); every lore's
 * spells (an Arcane Familiar, or a Lore Familiar with two lores); or its
 * core lore's
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function renderCaster(caster, unitSelections) {
  if (caster.lores.length > 0 && caster.lores.every((l) => LORES[l]?.bound))
    return renderBoundCaster(caster);
  const { canChoose, multiLore, wizardingHat } =
    caster.spellSelectionMode ?? {};
  if (wizardingHat) return renderHatCasterSection(caster, unitSelections);
  if (multiLore)
    return renderAllLoresCasterSection(
      caster,
      unitSelections,
      "Arcane Familiar",
    );
  if (canChoose && caster.lores.length === 2)
    return renderAllLoresCasterSection(caster, unitSelections, "Lore Familiar");
  return renderCoreLoreCaster(caster, unitSelections);
}

/**
 * A caster with only bound spells: always available, nothing to choose
 * @param {import("../types").Unit} caster
 */
function renderBoundCaster(caster) {
  const boundSpells = caster.lores.flatMap((l) => LORES[l]?.spells || []);
  return `
              <div class="mb-6 last:mb-0 pb-4 border-b border-wh-border last:border-0">
                <div class="mb-2">
                  <span class="font-semibold text-wh-text">${caster.name}</span>
                </div>
${wizardryBlock(caster)}
                <p class="text-xs text-wh-muted mb-2">Bound Spells — always available, no selection required.</p>
                <div class="space-y-1">
                  ${boundSpells
                    .map(
                      (s) => `
                    <div class="flex justify-between text-xs text-wh-muted py-0.5">
                      <span>${s.name}</span>
                      <span class="font-mono">${s.cv}</span>
                    </div>
                  `,
                    )
                    .join("")}
                </div>
              </div>
            `;
}

/**
 * A caster choosing from one core lore (a select when it has several),
 * with its faction lores' signature spells
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function renderCoreLoreCaster(caster, unitSelections) {
  const { canChoose, maxSpells } = caster.spellSelectionMode ?? {};
  const coreLoreKey =
    caster.activeLore || (caster.lores.length > 0 ? caster.lores[0] : null);
  const loreChoice =
    caster.lores.length > 1
      ? `
              <div class="mb-3">
                <label class="text-xs text-wh-muted">Core Lore:</label>
                <select class="lore-select bg-wh-card border border-wh-border rounded px-2 py-1 text-sm text-wh-text ml-1"
                  data-unit-id="${caster.id}">
                  ${caster.lores
                    .map(
                      (
                        l,
                      ) => `<option value="${l}" ${l === coreLoreKey ? "selected" : ""}>
                      ${LORES[l] ? LORES[l].name : formatSlug(l)}
                    </option>`,
                    )
                    .join("")}
                </select>
              </div>
            `
      : `
              <div class="mb-3">
                <span class="text-xs text-wh-muted">Core Lore:</span>
                <span class="text-sm text-wh-text ml-1">${coreLoreKey && LORES[coreLoreKey] ? LORES[coreLoreKey].name : "None"}</span>
              </div>
            `;
  return `
          <div class="mb-6 last:mb-0 pb-4 border-b border-wh-border last:border-0">
            <div class="flex items-center gap-2 mb-2">
              <span class="font-semibold text-wh-text">${caster.name}</span>
              ${canChoose ? badgeHtml("Lore Familiar") : ""}
              ${counterHtml(caster, unitSelections)}
            </div>
${wizardryBlock(caster)}

            <!-- Core lore selector -->
            ${loreChoice}

            ${maxSpells === 1 ? '<p class="text-xs text-wh-muted mb-2">Cursed Coven: choose 1 spell from the selected lore.</p>' : ""}
            <div class="spell-list" data-unit-id="${caster.id}" data-lore="${coreLoreKey || ""}">
              ${coreLoreKey ? renderCasterSpells(coreLoreKey, caster, unitSelections, caster.factionLores) : '<p class="text-sm text-wh-muted">Select a lore above</p>'}
            </div>
          </div>
        `;
}

/**
 * A caster choosing from every lore it has
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 * @param {string} badge - why it may: Arcane Familiar, Lore Familiar
 */
function renderAllLoresCasterSection(caster, unitSelections, badge) {
  const renderableLores = caster.lores.filter(
    (loreKey) => !LORES[loreKey]?.bound,
  );
  /** @param {string} indent */
  const head = (indent) => `
${indent}<div class="mb-6 last:mb-0 pb-4 border-b border-wh-border last:border-0">
${indent}  <div class="flex items-center gap-2 mb-2">
${indent}    <span class="font-semibold text-wh-text">${caster.name}</span>
${indent}    ${badgeHtml(badge)}
${indent}    ${counterHtml(caster, unitSelections)}
${indent}  </div>
${wizardryBlock(caster)}`;

  if (renderableLores.length === 0) {
    return `${head("      ")}
        <p class="text-xs text-wh-muted">No spells available.</p>
      </div>
    `;
  }

  return `${head("    ")}
      <p class="text-xs text-wh-muted mb-3">Select spells from all available lores.</p>
      ${renderableLores
        .map((loreKey) => {
          const lore = LORES[loreKey];
          if (!lore) return "";
          return `
            <div class="mb-3">
              <div class="text-xs text-wh-muted mb-1">${lore.name}:</div>
              <div class="space-y-1">
                ${lore.spells
                  .map((spell) =>
                    renderSpellCheckbox(
                      loreKey,
                      spell,
                      caster.id,
                      unitSelections,
                      false,
                    ),
                  )
                  .join("")}
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

/**
 * A Wizarding Hat's wearer: one Lore of Magic, chosen from a dropdown, and
 * one spell from it (the one rolled, or the lore's signature spell instead)
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function renderHatCasterSection(caster, unitSelections) {
  const chosen = caster.lores.includes(caster.activeLore ?? "")
    ? caster.activeLore
    : null;
  return `
    <div class="mb-6 last:mb-0 pb-4 border-b border-wh-border last:border-0">
      <div class="flex items-center gap-2 mb-2">
        <span class="font-semibold text-wh-text">${caster.name}</span>
        ${badgeHtml("Wizarding Hat")}
        ${counterHtml(caster, unitSelections)}
      </div>
${wizardryBlock(caster)}
      <div class="mb-3">
        <label class="text-xs text-wh-muted">Lore of Magic:</label>
        <select class="lore-select bg-wh-card border border-wh-border rounded px-2 py-1 text-sm text-wh-text ml-1"
          data-unit-id="${caster.id}">
          <option value="" ${chosen ? "" : "selected"}>Choose a lore</option>
          ${caster.lores
            .map(
              (l) =>
                `<option value="${l}" ${l === chosen ? "selected" : ""}>${LORES[l]?.name ?? formatSlug(l)}</option>`,
            )
            .join("")}
        </select>
      </div>
      <div class="spell-list" data-unit-id="${caster.id}" data-lore="${chosen ?? ""}">
        ${hatSpells(chosen, caster, unitSelections)}
      </div>
    </div>
  `;
}

/**
 * The chosen lore's spells for a Wizarding Hat: one pick, its signature
 * spell among them (it replaces the rolled spell, as any Wizard's may)
 * @param {string | null | undefined} loreKey
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 */
function hatSpells(loreKey, caster, unitSelections) {
  const lore = loreKey ? LORES[loreKey] : null;
  if (!loreKey || !lore)
    return '<p class="text-sm text-wh-muted">Choose the Lore of Magic you rolled on, then the spell.</p>';
  return `
    <p class="text-xs text-wh-muted mb-2">Pick the spell you rolled, or the signature spell instead (one only).</p>
    <div class="space-y-1">
      ${lore.spells.map((spell) => renderSpellCheckbox(loreKey, spell, caster.id, unitSelections, false, true)).join("")}
    </div>
  `;
}

/**
 * A signature spell's checkbox
 * @param {{ loreKey: string, spell: import("../types").Spell }} sig
 * @param {string} unitId
 * @param {Record<string, boolean>} unitSelections
 */
function signatureCheckbox({ loreKey, spell }, unitId, unitSelections) {
  const spellKey = `${loreKey}:${spell.num}:${spell.name}`;
  return `
            <label class="flex items-center gap-2 py-1 px-2 rounded hover:bg-wh-card text-sm cursor-pointer">
              <input type="checkbox" class="spell-checkbox accent-wh-purple"
                data-unit-id="${unitId}" data-spell-key="${spellKey}"
                ${unitSelections[spellKey] ? "checked" : ""} />
              <span class="font-mono text-xs text-wh-muted w-4">S</span>
              <span class="text-wh-text flex-1">${spell.name}</span>
              <span class="spell-type-${spell.type} text-xs">${getSpellTypeLabel(spell.type)}</span>
              <span class="text-wh-accent font-mono text-xs">${spell.cv}</span>
            </label>
          `;
}

/**
 * A caster's spells from its core lore, with its faction lores' signature
 * spells; a flat list for a Lore Familiar or the Cursed Coven
 * @param {string} coreLoreKey
 * @param {import("../types").Unit} caster
 * @param {Record<string, boolean>} unitSelections
 * @param {string[]} factionLoreKeys
 */
function renderCasterSpells(
  coreLoreKey,
  caster,
  unitSelections,
  factionLoreKeys,
) {
  const coreLore = LORES[coreLoreKey];
  if (!coreLore)
    return `<p class="text-sm text-wh-muted">Unknown lore: ${coreLoreKey}</p>`;

  // canChoose (Lore Familiar) and maxSpells === 1 (Cursed Coven) both render all
  // spells as a flat checkbox list rather than the standard signature/numbered split.
  if (
    caster.spellSelectionMode?.canChoose ||
    caster.spellSelectionMode?.maxSpells === 1
  ) {
    return `
      <div class="space-y-1">
        ${coreLore.spells.map((spell) => renderSpellCheckbox(coreLoreKey, spell, caster.id, unitSelections, false)).join("")}
      </div>
    `;
  }

  // one group per lore: the core lore's signature spells, then each faction lore's
  const loreGroups = [
    { loreKey: coreLoreKey, lore: coreLore, headClass: "text-wh-muted" },
    ...factionLoreKeys
      .filter((fKey) => LORES[fKey])
      .map((fKey) => ({
        loreKey: fKey,
        lore: LORES[fKey],
        headClass: "text-wh-purple",
      })),
  ]
    .map((g) => ({
      ...g,
      signatures: g.lore.spells
        .filter((s) => s.num === "S")
        .map((spell) => ({ loreKey: g.loreKey, spell })),
    }))
    .filter((g) => g.signatures.length > 0);
  const numberedSpells = coreLore.spells.filter((s) => s.num !== "S");

  let html = loreGroups
    .map(
      (g) => `
    <div class="mb-3">
      <div class="text-xs ${g.headClass} mb-1">${g.lore.name}:</div>
      <div class="space-y-1">
        ${g.signatures.map((sig) => signatureCheckbox(sig, caster.id, unitSelections)).join("")}
      </div>
    </div>
  `,
    )
    .join("");
  if (numberedSpells.length > 0) {
    html += `
      <div>
        <div class="text-xs text-wh-muted mb-1">Spells (${coreLore.name}):</div>
        <div class="space-y-1">
          ${numberedSpells.map((spell) => renderSpellCheckbox(coreLoreKey, spell, caster.id, unitSelections, false)).join("")}
        </div>
      </div>
    `;
  }
  return html;
}

/**
 * A spell's checkbox
 * @param {string} loreKey
 * @param {import("../types").Spell} spell
 * @param {string} unitId
 * @param {Record<string, boolean>} unitSelections
 * @param {boolean} disabled
 * @param {boolean} [hatPick] - the one spell a Wizarding Hat allows
 */
function renderSpellCheckbox(
  loreKey,
  spell,
  unitId,
  unitSelections,
  disabled,
  hatPick = false,
) {
  const spellKey = `${loreKey}:${spell.num}:${spell.name}`;
  const isChecked = unitSelections[spellKey];

  return `
    <label class="flex items-center gap-2 py-1 px-2 rounded hover:bg-wh-card text-sm cursor-pointer has-disabled:opacity-40 has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent">
      <input type="checkbox"
        class="spell-checkbox accent-wh-purple disabled:cursor-not-allowed"
        data-unit-id="${unitId}"
        data-spell-key="${spellKey}"
        ${hatPick ? "data-hat-pick" : ""}
        ${isChecked ? "checked" : ""}
        ${disabled ? "disabled" : ""} />
      <span class="font-mono text-xs text-wh-muted w-4">${spell.num}</span>
      <span class="text-wh-text flex-1">${spell.name}</span>
      <span class="spell-type-${spell.type} text-xs">${getSpellTypeLabel(spell.type)}</span>
      <span class="text-wh-accent font-mono text-xs">${spell.cv}</span>
    </label>
  `;
}

/**
 * @param {import("../types").Army} army
 */
export function bindSpellSelectors(army) {
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll(".lore-select")
  ).forEach((select) => {
    select.addEventListener("change", () => {
      const unitId = dataOf(select, "unitId");
      const loreKey = select.value;

      const caster = army.units.find((u) => u.id === unitId);
      if (caster) caster.activeLore = loreKey;
      saveActiveLore(unitId, loreKey);

      const selections = getSpellSelections();
      selections[unitId] = {};
      saveSpellSelections(selections);

      const container = /** @type {HTMLElement | null} */ (
        document.querySelector(`.spell-list[data-unit-id="${unitId}"]`)
      );
      if (container && caster) {
        container.dataset.lore = loreKey;
        container.innerHTML = caster.spellSelectionMode?.wizardingHat
          ? hatSpells(loreKey, caster, selections[unitId])
          : renderCasterSpells(
              loreKey,
              caster,
              selections[unitId],
              caster.factionLores,
            );
        bindSpellCheckboxes();
      }
    });
  });

  bindSpellCheckboxes();
}

/**
 * Update every caster's counter, and disable the unticked boxes of a caster
 * at its limit (a Wizarding Hat's boxes stay: picking one replaces the other)
 */
function refreshSpellLimits() {
  document.querySelectorAll(".spell-count").forEach((counter) => {
    const unitId = dataOf(/** @type {HTMLElement} */ (counter), "unitId");
    const limit = Number(/** @type {HTMLElement} */ (counter).dataset.limit);
    const boxes = /** @type {HTMLInputElement[]} */ ([
      ...document.querySelectorAll(`.spell-checkbox[data-unit-id="${unitId}"]`),
    ]);
    const count = boxes.filter((b) => b.checked).length;
    counter.textContent = `${count} / ${limit} spells`;
    counter.classList.toggle("text-red-500", count > limit);
    counter.classList.toggle("text-wh-muted", count <= limit);
    for (const b of boxes)
      b.disabled =
        count >= limit && !b.checked && !b.hasAttribute("data-hat-pick");
  });
}

function bindSpellCheckboxes() {
  /** @type {NodeListOf<HTMLInputElement>} */ (
    document.querySelectorAll(".spell-checkbox")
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
      refreshSpellLimits();
    });
  });
  refreshSpellLimits();
}
