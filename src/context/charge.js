import { panel, fold } from "./panel.js";
import { joinedCharacters, hasRuleWith } from "../utils/characters.js";
import { SPECIAL_RULES } from "../data/special-rules.js";
import {
  randomMovement,
  normaliseRuleName,
  extractFlyMovement,
  baseMovement,
} from "../helpers.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import {
  getStepInfo,
  cover,
  chipsForNames,
  plainChip,
  chipsHtml,
} from "./chips.js";
import { roleIcons } from "../utils/roles.js";
import { unitEffectLines, movesUnit } from "./effects.js";

// Build lookup: normalised rule name → chargeMod object
const CHARGE_MOD_RULES = new Map();
for (const rule of SPECIAL_RULES) {
  if (rule.chargeMod) {
    CHARGE_MOD_RULES.set(rule.id, rule.chargeMod);
    if (rule.aliases) {
      for (const a of rule.aliases)
        CHARGE_MOD_RULES.set(a.toLowerCase(), rule.chargeMod);
    }
  }
}

/**
 * @param {import("../types").Unit} unit
 * @param {import("../types").Mount | null} mountData
 * @returns {import("../types").ChargeMod[]}
 */
function detectChargeMods(unit, mountData) {
  const mods = [];
  const seen = new Set();

  // From special rules (resolved array of objects)
  for (const rule of unit.specialRules || []) {
    const norm = normaliseRuleName(rule.displayName || "").toLowerCase();
    const mod = CHARGE_MOD_RULES.get(rule.id) ?? CHARGE_MOD_RULES.get(norm);
    if (mod && !seen.has(mod.tag)) {
      seen.add(mod.tag);
      mods.push({ ...mod, source: rule.displayName });
    }
  }

  // From mount
  if (mountData?.rules.includes("Swiftstride")) {
    const mod = CHARGE_MOD_RULES.get("swiftstride");
    if (mod && !seen.has(mod.tag)) {
      seen.add(mod.tag);
      mods.push({ ...mod, source: "Swiftstride" });
    }
  }

  // From magic items (already resolved objects; includes banner chargeMods)
  for (const item of unit.magicItems || []) {
    if (item.chargeMod && !seen.has(item.chargeMod.tag)) {
      seen.add(item.chargeMod.tag);
      mods.push({ ...item.chargeMod, source: item.name });
    }
  }

  mods.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  return mods;
}

/**
 * Rules that matter when charging but don't change its range: Terror (its
 * own or its mount's) and Impetuous (its own, or from an item it or a
 * joined character carries: the Virtue of the Impetuous Knight…)
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} joined
 * @returns {import("../types").ChargeMod[]}
 */
function chargeFlags(unit, joined) {
  // a unit that includes one or more Impetuous models (items grant it)
  const impetuous = [unit, ...joined].some((m) => hasRuleWith(m, "impetuous"));
  /** @type {import("../types").ChargeMod[]} */
  const flags = [];
  if (hasRuleWith(unit, "causesTerror"))
    flags.push({
      range: 0,
      tag: "Terror",
      color: "red",
      order: 20,
      source: "Terror",
    });
  if (impetuous)
    flags.push({
      range: 0,
      tag: "Impetuous",
      color: "amber",
      order: 21,
      source: "Impetuous",
    });
  return flags;
}

/**
 * The charge's modifiers as tags (the opponent's turn): "Swift +3\""
 * @param {import("../types").ChargeMod[]} mods
 */
function chargeTags(mods) {
  const colors = {
    green: "text-wh-phase-movement bg-wh-phase-movement/10",
    orange: "text-orange-400 bg-orange-400/10",
    red: "text-red-400 bg-red-400/10",
    amber: "text-amber-300 bg-amber-300/10",
  };
  return mods
    .map(
      (m) =>
        `<span class="${colors[m.color] || colors.orange} rounded px-1 text-xs font-mono">${m.tag}${m.range ? ` +${m.range}"` : ""}</span>`,
    )
    .join("");
}

/**
 * Your Declare Charges step: the charge's modifiers (by their full name,
 * the distance already counts them) and the unit's other rules and items
 * at this step, as chips under its name
 * @param {import("../types").Unit} u
 * @param {import("../types").ChargeMod[]} mods
 */
function chargeChips(u, mods) {
  const info = getStepInfo();
  if (!info) return "";
  cover(u.id);
  const mine = info.get(u.id) ?? [];
  const named = chipsForNames(
    mine,
    mods.flatMap((m) => (m.source ? [m.source] : [])),
    (name) => plainChip(name, u.name, plainLabel(u)),
  );
  const shown = new Set(named.map((c) => c.key));
  return chipsHtml([...named, ...mine.filter((c) => !shown.has(c.key))]);
}

/**
 * A unit's charge distances (ground and fly), with what changes them: its
 * own and its joined characters' items and rules
 * @param {import("../types").Unit} u
 * @param {import("../types").Unit[]} joined - characters with the unit
 */
function chargeRowOf(u, joined) {
  const flyMv = extractFlyMovement(u);
  const chargeMods = detectChargeMods(u, u.mount ?? null);
  // the joined characters' items (one of each kind)
  const seenTags = new Set(chargeMods.map((m) => m.tag));
  for (const item of joined.flatMap((c) => c.magicItems || [])) {
    if (item.chargeMod && !seenTags.has(item.chargeMod.tag)) {
      seenTags.add(item.chargeMod.tag);
      chargeMods.push({ ...item.chargeMod, source: item.name });
    }
  }
  chargeMods.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const rangeBonus = chargeMods.reduce((sum, m) => sum + m.range, 0);
  chargeMods.push(...chargeFlags(u, joined));
  const baseMv = baseMovement(u);
  const groundCharge = baseMv != null ? baseMv + 6 + rangeBonus : null;
  const flyCharge = flyMv != null ? flyMv + 6 + rangeBonus : null;
  return {
    u,
    groundCharge,
    flyCharge,
    chargeMods,
    maxCharge: Math.max(groundCharge || 0, flyCharge || 0),
    joined,
  };
}

/**
 * Why a unit doesn't take a Fear test before charging a Fear-causing
 * enemy, or null if it does: models that cause Fear (or Terror, which
 * causes Fear) are immune to it, and a unit that is Immune to Psychology
 * passes it. A joined character's Fear doesn't make their unit immune.
 * @param {import("../types").Unit} u
 * @returns {string | null}
 */
export function fearImmunity(u) {
  if (hasRuleWith(u, "immuneToPsychology")) return "Immune to Psychology";
  if (hasRuleWith(u, "causesTerror")) return "causes Terror";
  if (hasRuleWith(u, "causesFear")) return "causes Fear";
  return null;
}

/** The Fear test before a charge (tow.whfb.app/special-rules/fear) */
const FEAR_TEST_NOTE = `<p class="text-xs text-wh-muted mb-2">Charging an enemy that causes Fear and has a higher Unit Strength takes a Leadership test first: if it fails, the charge fails. Units marked <span class="text-orange-400/70">No Fear test</span> don't take it.</p>`;

/**
 * One unit's line: its name and changes, then its fly and ground charge
 * @param {ReturnType<typeof chargeRowOf>} row
 * @param {import("../types").Army} army
 */
function renderChargeRow(
  { u, groundCharge, flyCharge, chargeMods, joined },
  army,
  { fearNotes = false } = {},
) {
  const immune = fearNotes ? fearImmunity(u) : null;
  const fly =
    flyCharge != null
      ? `<span class="text-blue-400 text-xs mr-1">Fly</span><span class="text-blue-400 font-mono text-xs">${flyCharge}"</span>${groundCharge != null ? '<span class="text-wh-muted text-xs mx-1">/</span>' : ""}`
      : "";
  const ground =
    groundCharge != null
      ? `<span class="text-wh-phase-movement font-mono text-xs">${groundCharge}"</span>`
      : "";
  return `
            <div class="text-sm py-1 px-2 rounded bg-wh-card">
              <div class="flex justify-between items-center gap-2">
                <div class="flex flex-wrap items-center gap-1">
                  <span class="text-wh-text">${unitLabel(u)}${roleIcons(u)}</span>
                  ${getStepInfo() ? "" : chargeTags(chargeMods)}
                </div>
                <div class="text-right shrink-0">
                  ${fly}
                  ${ground}
                </div>
              </div>
              ${getStepInfo() ? chargeChips(u, chargeMods) : ""}
              ${immune ? `<div class="text-[11px] text-orange-400/70 mt-0.5">No Fear test (${immune})</div>` : ""}
              ${unitEffectLines(army, u.id, movesUnit)}
              ${
                joined.length > 0
                  ? `<div class="text-wh-muted text-[10px] mt-0.5">${joined.map((c) => `${c.name}${roleIcons(c)}`).join(", ")}</div>`
                  : ""
              }
            </div>
        `;
}

/**
 * Max Declarable Charge: each unit that can declare one, furthest first
 * (not joined characters, war machines or random movers; chariots can)
 * @param {import("../types").Army} army
 * @param {{ folded?: boolean }} [opts] - folded: closed until tapped
 * @returns {string}
 */
export function renderChargeContext(army, { folded = false } = {}) {
  const { isJoined, joinedTo } = joinedCharacters(army);
  const rows = army.units
    .filter(
      (u) =>
        !isJoined(u.id) &&
        !u.stats?.[0]?.troopType?.includes("WM") &&
        !randomMovement(u),
    )
    .map((u) => chargeRowOf(u, joinedTo(u.id)))
    .sort((a, b) => b.maxCharge - a.maxCharge);
  if (rows.length === 0) return "";

  return (
    folded
      ? (
          /** @type {Parameters<typeof panel>[0]} */ c,
          /** @type {string} */ t,
          /** @type {string} */ b,
        ) => fold(c, t, b, { summary: `${rows.length} units` })
      : panel
  )(
    "phase",
    "Max Declarable Charge",
    `
      ${folded ? "" : FEAR_TEST_NOTE}
      <div class="space-y-1">
        ${rows.map((row) => renderChargeRow(row, army, { fearNotes: !folded })).join("")}
      </div>
  `,
  );
}
