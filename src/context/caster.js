import { panel } from "./panel.js";
import { blastTemplateButton } from "../tools/launchers.js";
import { LORES, getSpellTypeLabel } from "../data/spells.js";
import { getCasters } from "../army.js";
import { getSpellSelections } from "../state.js";
import { renderMiscastTable } from "./miscast.js";
import { spellEffect } from "../data/spell-effects.js";

/**
 * @param {import("../types").Unit} caster
 */
export function getKnownSpells(caster) {
  const selections = getSpellSelections();
  const unitSel = selections[caster.id] || {};
  const spells = [];

  // Auto-include all spells from bound lores (no selection needed)
  for (const loreKey of caster.lores || []) {
    const lore = LORES[loreKey];
    if (lore?.bound) {
      for (const spell of lore.spells) {
        spells.push({ ...spell, loreKey, loreName: lore.name });
      }
    }
  }

  // Include selected spells from non-bound lores
  for (const [key, selected] of Object.entries(unitSel)) {
    if (!selected) continue;
    const parts = key.split(":");
    if (parts.length < 3) continue;
    const loreKey = parts[0];
    const num = parts[1];
    const name = parts.slice(2).join(":");
    const lore = LORES[loreKey];
    if (!lore || lore.bound) continue;
    const spell = lore.spells.find(
      (s) => String(s.num) === num && s.name === name,
    );
    if (spell) spells.push({ ...spell, loreKey, loreName: lore.name });
  }

  return spells;
}

/**
 * @param {import("../types").Army} army
 * @param {import("../types").SpellType[]} allowedTypes
 * @returns {string}
 */
export function renderCasterContext(army, allowedTypes) {
  const casters = getCasters(army);
  if (casters.length === 0) return "";

  const castersWithSpells = casters
    .map((c) => {
      const known = getKnownSpells(c);
      const filtered = known.filter((s) => allowedTypes.includes(s.type));
      return { caster: c, spells: filtered };
    })
    .filter((c) => c.spells.length > 0);

  if (castersWithSpells.length === 0) return "";

  const label =
    allowedTypes.length === 1
      ? getSpellTypeLabel(allowedTypes[0]) + " Spells"
      : "Spells";

  return panel(
    "magic",
    label,
    `
      ${castersWithSpells
        .map(
          ({ caster: c, spells }) => `
        <div class="mb-3 last:mb-0 p-2 rounded bg-wh-card">
          <div class="flex justify-between items-center mb-1">
            <span class="font-semibold text-wh-text">${c.name}</span>
          </div>
          <div class="space-y-0.5">
            ${spells
              .map(
                (s) => `
              <div class="flex justify-between text-xs">
                <span class="flex items-center gap-1.5">
                  <span class="spell-type-${s.type}">${s.name}</span>
                  ${s.template && s.type !== "magical-vortex" ? blastTemplateButton({ size: s.template }) : ""}
                </span>
                <div class="flex gap-2">
                  ${s.range ? `<span class="text-wh-muted font-mono">${s.range}</span>` : ""}
                  <span class="text-wh-accent font-mono">${s.cv}</span>
                </div>
              </div>
              ${spellEffect(s.name) ? `<p class="text-[11px] text-wh-muted leading-snug mb-1">${spellEffect(s.name)}</p>` : ""}
            `,
              )
              .join("")}
          </div>
        </div>
      `,
        )
        .join("")}
      ${renderMiscastTable()}
  `,
  );
}
