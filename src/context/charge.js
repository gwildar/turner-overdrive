import { joinedCharacters, hasRuleWith } from "../utils/characters.js";
import { SPECIAL_RULES } from "../data/special-rules.js";
import {
  randomMovement,
  extractFlyMovement,
  baseMovement,
} from "../utils/movement.js";
import { normaliseRuleName } from "../utils/rules.js";
import { plainLabel } from "../utils/unit-name.js";
import { getStepInfo, cover } from "../views/chip-coverage.js";
import { chipsForNames, plainChip } from "../rules/step-chips.js";
import { movesUnit } from "../rules/effects.js";
import { rowOf, joinedRow, effectsBands } from "./row-view.js";
import { renderPanel } from "../widgets/render.js";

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

/** A charge modifier's colour, as a tint */
/** @type {Record<string, import("../types").Tint>} */
const MOD_TINT = {
  green: "movement",
  orange: "combat",
  red: "shooting",
  amber: "accent",
};

/**
 * The charge's modifiers as lines (the opponent's turn, no chips):
 * "Swift +3\""
 * @param {import("../types").ChargeMod[]} mods
 * @returns {import("../types").Line[]}
 */
function chargeLines(mods) {
  return mods.map((m) => ({
    text: `${m.tag}${m.range ? ` +${m.range}"` : ""}`,
    tint: MOD_TINT[m.color] ?? "combat",
  }));
}

/**
 * Your Declare Charges step: the charge's modifiers (by their full name,
 * the distance already counts them) and the unit's other rules and items
 * at this step, as chips under its name
 * @param {import("../types").Unit} u
 * @param {import("../types").ChargeMod[]} mods
 * @returns {import("../types").Chip[]}
 */
function chargeChips(u, mods) {
  const info = getStepInfo();
  if (!info) return [];
  cover(u.id);
  const mine = info.get(u.id) ?? [];
  const named = chipsForNames(
    mine,
    mods.flatMap((m) => (m.source ? [m.source] : [])),
    (name) => plainChip(name, u.name, plainLabel(u)),
  );
  const shown = new Set(named.map((c) => c.key));
  return [...named, ...mine.filter((c) => !shown.has(c.key))];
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
const FEAR_TEST_NOTE = `<p class="text-xs text-wh-muted">Charging an enemy that causes Fear and has a higher Unit Strength takes a Leadership test first: if it fails, the charge fails. Units marked <span class="text-wh-fear/70">No Fear test</span> don't take it.</p>`;

/**
 * One unit's row: its charge (fly, then ground) in a pill, what changes it
 * (chips on your turn, lines on the opponent's), why it takes no Fear test
 * @param {ReturnType<typeof chargeRowOf>} row
 * @param {import("../types").Army} army
 * @param {{ fearNotes?: boolean }} [opts]
 * @returns {import("../types").RowView}
 */
function chargeRow(
  { u, groundCharge, flyCharge, chargeMods, joined },
  army,
  { fearNotes = false } = {},
) {
  const immune = fearNotes ? fearImmunity(u) : null;
  const value = [
    flyCharge != null ? `Fly ${flyCharge}"` : "",
    groundCharge != null ? `${groundCharge}"` : "",
  ]
    .filter(Boolean)
    .join(" / ");
  const onChipStep = Boolean(getStepInfo());
  return rowOf(u, {
    pills: value ? [{ label: "Charge", value, tint: "movement" }] : [],
    chips: chargeChips(u, chargeMods),
    lines: [
      ...(onChipStep ? [] : chargeLines(chargeMods)),
      ...(immune
        ? [
            {
              text: `No Fear test (${immune})`,
              tint: /** @type {const} */ ("combat"),
            },
          ]
        : []),
    ],
    bands: effectsBands(army, u.id, movesUnit),
    joined: joined.map(joinedRow),
  });
}

/**
 * Max Declarable Charge: each unit that can declare one, furthest first
 * (not joined characters, war machines or random movers; chariots can)
 * @param {import("../types").Army} army
 * @param {{ folded?: boolean }} [opts] - folded: closed until tapped (the
 *   opponent's turn)
 * @returns {import("../types").PanelView | null}
 */
export function chargeView(army, { folded = false } = {}) {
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
  if (rows.length === 0) return null;
  return {
    colour: "phase",
    title: "Max Declarable Charge",
    ...(folded
      ? { fold: { summary: `${rows.length} units` } }
      : { intro: FEAR_TEST_NOTE }),
    rows: rows.map((row) => chargeRow(row, army, { fearNotes: !folded })),
  };
}

/**
 * @param {import("../types").Army} army
 * @param {{ folded?: boolean }} [opts]
 */
export const renderChargeContext = (army, opts) =>
  renderPanel(chargeView(army, opts));
