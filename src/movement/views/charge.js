/**
 * The Charge panel: each unit's charge range, the rules that change it,
 * and the Fear test note
 */
import { hasRuleWith, joinedCharacters } from "../../core/rules/characters.js";
import {
  randomMovement,
  extractFlyMovement,
  baseMovement,
  movementWithBanners,
} from "../rules/movement.js";
import { plainLabel } from "../../utils/unit-name.js";
import { getStepInfo, cover } from "../../core/views/chip-coverage.js";
import { chipsForNames, plainChip } from "../../core/rules/step-chips.js";
import { withBannerLines } from "./banner-lines.js";
import { movesUnit } from "../../core/rules/effects.js";
import { rowOf, joinedRow, effectsBands } from "../../core/views/row-view.js";
import { renderPanel } from "../../widgets/render.js";
import {
  chargeFlags,
  detectChargeMods,
  fearImmunity,
} from "../rules/charge.js";
import { isWarMachine } from "../../utils/unit-profile.js";
import { currentGame } from "../../state.js";

/** A charge modifier's colour, as a tint */
/** @type {Record<string, import("../../widgets/types").Tint>} */
const MOD_TINT = {
  green: "movement",
  orange: "combat",
  red: "shooting",
  amber: "accent",
};

/**
 * The charge's modifiers as lines (the opponent's turn, no chips):
 * "Swift +3\""
 * @param {import("../../types").ChargeMod[]} mods
 * @returns {import("../../widgets/types").Line[]}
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
 * @param {import("../../types").Unit} u
 * @param {import("../../types").ChargeMod[]} mods
 * @returns {import("../../widgets/types").Chip[]}
 */
function chargeChips(u, mods) {
  const info = getStepInfo();
  if (!info) return [];
  cover(u.id);
  const mine = info.get(u.id) ?? [];
  const named = chipsForNames(
    mine,
    mods.flatMap((m) => (m.source ? [m.source] : [])),
    (name) =>
      plainChip(name, {
        owner: u.name,
        label: plainLabel(u),
        version: u.rulesVersion,
      }),
  );
  const shown = new Set(named.map((c) => c.key));
  return [...named, ...mine.filter((c) => !shown.has(c.key))];
}

/**
 * A unit's charge distances (ground and fly), with what changes them: its
 * own and its joined characters' items and rules
 * @param {import("../../types").Unit} u
 * @param {import("../../types").Unit[]} joined - characters with the unit
 * @param {import("../../state.js").GameState} game
 */
function chargeRowOf(u, joined, game) {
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
  const own = baseMovement(u);
  const { m, banners } = movementWithBanners(own, { host: u, joined }, game);
  const charge = (/** @type {number | null} */ mv) =>
    mv != null ? mv + 6 + rangeBonus : null;
  const groundCharge = charge(m);
  const flyCharge = charge(flyMv);
  return {
    u,
    groundCharge,
    // before a banner changed it
    groundWas: m !== own ? charge(own) : null,
    flyCharge,
    banners,
    chargeMods,
    maxCharge: Math.max(groundCharge || 0, flyCharge || 0),
    joined,
  };
}

/** The Fear test before a charge (tow.whfb.app/special-rules/fear) */
const FEAR_TEST_NOTE = `<p class="text-xs text-wh-muted">Charging an enemy that causes Fear and has a higher Unit Strength takes a Leadership test first: if it fails, the charge fails. Units marked <span class="text-wh-fear/70">No Fear test</span> don't take it.</p>`;

/**
 * One unit's row: its charge (fly, then ground) in a pill, what changes it
 * (chips on your turn, lines on the opponent's), why it takes no Fear test
 * @param {ReturnType<typeof chargeRowOf>} row
 * @param {import("../../types").Army} army
 * @param {{ fearNotes?: boolean }} [opts]
 * @returns {import("../../widgets/types").RowView}
 */
function chargeRow(
  { u, groundCharge, groundWas, flyCharge, banners, chargeMods, joined },
  army,
  { fearNotes = false } = {},
) {
  const immune = fearNotes ? fearImmunity(u) : null;
  const distances = (/** @type {number | null} */ ground) =>
    [
      flyCharge != null ? `Fly ${flyCharge}"` : "",
      ground != null ? `${ground}"` : "",
    ]
      .filter(Boolean)
      .join(" / ");
  const value = distances(groundCharge);
  const onChipStep = Boolean(getStepInfo());
  return withBannerLines(
    rowOf(u, {
      pills: value
        ? [
            {
              label: "Charge",
              value,
              ...(groundWas != null ? { was: distances(groundWas) } : {}),
              tint: "movement",
            },
          ]
        : [],
      chips: chargeChips(u, chargeMods),
      lines: [
        ...(onChipStep ? [] : chargeLines(chargeMods)),
        ...(u.mount?.frontArcOnly || hasRuleWith(u, "frontArcOnly")
          ? [{ text: "90° vision arc", tint: /** @type {const} */ ("muted") }]
          : []),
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
    }),
    banners,
  );
}

/**
 * Max Declarable Charge: each unit that can declare one, furthest first
 * (not joined characters, war machines or random movers; chariots can)
 * @param {import("../../types").Army} army
 * @param {{ folded?: boolean }} [opts] - folded: closed until tapped (the
 *   opponent's turn)
 * @returns {import("../../widgets/types").PanelView | null}
 */
export function chargeView(army, { folded = false } = {}) {
  const game = currentGame();
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);
  const rows = army.units
    .filter((u) => !isJoined(u.id) && !isWarMachine(u) && !randomMovement(u))
    .map((u) => chargeRowOf(u, joinedTo(u.id), game))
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
 * @param {import("../../types").Army} army
 * @param {{ folded?: boolean }} [opts]
 */
export const renderChargeContext = (army, opts) =>
  renderPanel(chargeView(army, opts));
