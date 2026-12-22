/**
 * The First Turn screen's weapon rolls panel: each bearer of a weapon
 * whose table is rolled after deployment (a Darkforged weapon), and the
 * table to tap what it rolled
 */
import { weaponRollsOf, weaponRollRow } from "../parsers/weapon-rolls.js";
import { getWeaponRolls, saveWeaponRoll } from "../state.js";
import { plainLabel } from "../utils/unit-name.js";

/** Text from the list or data, safe in HTML @param {string} s */
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * One bearer: its weapon's table, the roll taken shown, or its buttons
 * @param {import("../types").Unit} unit
 * @param {{ weapon: string, rows: import("../data/types").WeaponRoll[] }} table
 * @param {number | undefined} taken
 */
function bearerOf(unit, { weapon, rows }, taken) {
  const id = escapeHtml(unit.id);
  const row = taken ? weaponRollRow(rows, taken, unit) : null;
  const result = row
    ? `<div class="flex items-center gap-2 text-sm">
        <span class="font-mono text-wh-accent font-bold">${taken}</span>
        <span class="font-semibold text-wh-text">${escapeHtml(row.name)}</span>
        <span class="text-wh-muted">${escapeHtml(row.effect)}</span>
        <button type="button" data-unit="${id}" data-clear="1" aria-label="Roll again" class="ml-auto min-w-11 min-h-11 text-wh-muted">×</button>
      </div>`
    : `<div class="grid grid-cols-1 gap-1">${rows
        // as the row is for this bearer (a Wizard's Spell-wrought)
        .map((r) => weaponRollRow(rows, r.roll, unit) ?? r)
        .map(
          (r) =>
            `<button type="button" data-unit="${id}" data-roll="${r.roll}" class="flex items-center gap-2 text-left min-h-11 px-2 py-1.5 rounded border border-wh-border text-sm">
              <span class="font-mono text-wh-accent font-bold">${r.roll}</span>
              <span class="font-semibold text-wh-text">${escapeHtml(r.name)}</span>
              <span class="text-wh-muted">${escapeHtml(r.effect)}</span>
            </button>`,
        )
        .join("")}</div>`;
  return `
    <div class="py-2 border-t border-wh-border">
      <div class="text-sm text-wh-text mb-1">${escapeHtml(plainLabel(unit))} <span class="text-wh-muted">· ${escapeHtml(weapon)}</span></div>
      ${result}
    </div>`;
}

/**
 * The panel, or "" when no unit rolls for a weapon
 * @param {import("../types").Army} army
 */
export function renderWeaponRollsPanel(army) {
  const stored = getWeaponRolls();
  const bearers = army.units.flatMap((unit) =>
    weaponRollsOf(unit).map((table) => bearerOf(unit, table, stored[unit.id])),
  );
  if (!bearers.length) return "";
  return `
    <section id="weapon-rolls" class="text-left bg-wh-surface border border-wh-border rounded-lg mb-6 px-4 py-3">
      <h3 class="text-sm font-bold text-wh-accent">Weapon rolls</h3>
      <p class="text-sm text-wh-muted mt-1">Before the first turn, roll a D6 for each and tap what you rolled. It lasts the battle.</p>
      ${bearers.join("")}
    </section>`;
}

/**
 * Taps on the panel: a roll, or × to take it back; each change is saved,
 * then the screen is drawn again with the army reloaded
 * @param {() => void} rerender
 */
export function bindWeaponRollsPanel(rerender) {
  document.getElementById("weapon-rolls")?.addEventListener("click", (e) => {
    const b = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (e.target).closest("button[data-unit]")
    );
    if (!b) return;
    saveWeaponRoll(
      b.dataset.unit ?? "",
      b.dataset.clear ? null : Number(b.dataset.roll),
    );
    rerender();
  });
}
