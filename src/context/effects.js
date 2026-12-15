/**
 * Abilities and spells in effect: recorded when they happen (a Command
 * ability's Leadership test passed, an enchantment cast) and shown as a
 * reminder on the affected unit until they end.
 *
 * - "turn": until the end of your turn
 * - "next-start": until your next Start of Turn (through your opponent's
 *   turn)
 * - "dispelled": Remains in Play, until you end it
 */
import { spellMoves } from "../data/spell-effects.js";
import {
  getActiveEffects,
  saveActiveEffects,
  getRound,
  getIsOpponentTurn,
  getFirstTurn,
} from "../state.js";
import { troopTypeEntry } from "../data/troop-types.js";

/** Monstrous creatures and behemoths (not chariots, howdahs or cavalry) */
const isMonsterType = (/** @type {string | null | undefined} */ t) =>
  troopTypeEntry(t)?.group === "monster";
import {
  COMMAND_BUFFS,
  START_OF_TURN_ROLLS,
  itemBuffs,
} from "../data/buffs.js";
import { hasRule } from "../helpers.js";
import { panel } from "./panel.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import { roleIcons } from "../utils/roles.js";
import { joinedCharacters } from "../utils/characters.js";
import { findRule } from "../data/special-rules.js";
import { plainChip, renderChip, claimChip } from "./chips.js";

/** @typedef {import("../state.js").ActiveEffect} ActiveEffect */

/**
 * A monster: a monstrous creature or behemoth, or a model riding one
 * @param {import("../types").Unit} unit
 */
/**
 * A monstrous creature or behemoth, or a model riding one
 * @param {import("../types").Unit} unit
 */
const isMonster = (unit) =>
  (unit.stats?.[0]?.troopType ?? []).some(isMonsterType) ||
  isMonsterType(unit.mount?.troopType);

const UNTIL = {
  turn: "until the end of the turn",
  "next-start": "until your next Start of Turn",
  dispelled: "Remains in Play",
  moves: "until the unit moves",
};

/**
 * Whether an effect still applies now
 * @param {ActiveEffect} e
 */
export function isActive(e) {
  // these last until you end them
  if (e.until === "dispelled" || e.until === "moves") return true;
  const round = getRound();
  const opponent = getIsOpponentTurn();
  if (e.until === "turn") return round === e.round && !opponent;
  // until your next Start of Turn: your turn of its round, and the
  // opponent's turn after it (same round if you went first, the next if not)
  if (round === e.round) return !opponent || getFirstTurn() !== "opponent";
  return round === e.round + 1 && opponent && getFirstTurn() === "opponent";
}

/** Effects in play now (the ended ones are dropped) */
export function activeEffects() {
  const all = getActiveEffects();
  const live = all.filter(isActive);
  if (live.length !== all.length) saveActiveEffects(live);
  return live;
}

/**
 * Record an effect (replacing the same ability or spell from the same
 * source)
 * @param {Omit<ActiveEffect, "id" | "round">} e
 */
export function addEffect(e) {
  const id = `${e.source}:${e.ownerId}:${e.name}`;
  saveActiveEffects([
    ...activeEffects().filter((x) => x.id !== id),
    { ...e, id, round: getRound() },
  ]);
}

/** @param {string} id */
function endEffect(id) {
  saveActiveEffects(activeEffects().filter((x) => x.id !== id));
}

/**
 * The effects on these units (a unit and the characters with it)
 * @param {string[]} unitIds
 * @param {(e: ActiveEffect) => boolean} [only]
 */
function effectsOn(unitIds, only = () => true) {
  return activeEffects().filter((e) => unitIds.includes(e.unitId) && only(e));
}

/**
 * Effects as reminder lines: ⚡ an ability, 🔮 a spell; ✕ ends one
 * @param {ActiveEffect[]} effects
 */
export function effectLines(effects) {
  if (effects.length === 0) return "";
  return `<div class="mt-1 space-y-0.5">${effects
    .map(
      (e) => `
    <div class="flex items-start gap-1.5 text-[11px] leading-snug rounded px-1.5 py-0.5 ${e.source === "spell" ? "bg-wh-magic/10 text-wh-magic" : "bg-wh-accent/10 text-wh-accent"}">
      <span aria-hidden="true">${e.source === "spell" ? "\u{1F52E}" : "⚡"}</span>
      <span class="flex-1"><span class="font-semibold">${e.name}:</span> <span class="text-wh-text">${e.effect}</span> <span class="text-wh-muted">· ${UNTIL[e.until]}</span></span>
      <button type="button" data-effect-end="${escapeAttr(e.id)}" class="text-wh-muted hover:text-wh-text" title="End ${escapeAttr(e.name)}" aria-label="End ${escapeAttr(e.name)}">✕</button>
    </div>`,
    )
    .join("")}</div>`;
}

/**
 * Effects on a unit and the characters with it, for a row or card
 * @param {import("../types").Army} army
 * @param {string} unitId
 * @param {(e: ActiveEffect) => boolean} [only]
 */
export function unitEffectLines(army, unitId, only) {
  return effectLines(unitEffects(army, unitId, only));
}

/**
 * Effects on a unit and the characters with it
 * @param {import("../types").Army} army
 * @param {string} unitId
 * @param {(e: ActiveEffect) => boolean} [only]
 * @returns {ActiveEffect[]}
 */
export function unitEffects(army, unitId, only) {
  const { joinedTo } = joinedCharacters(army);
  return effectsOn([unitId, ...joinedTo(unitId).map((c) => c.id)], only);
}

/** Effects that change how a unit moves (their spell or ability says so) */
export const movesUnit = (/** @type {ActiveEffect} */ e) => Boolean(e.moves);

/**
 * The Command step: each ability that lasts beyond it, with a control to
 * record the Leadership test (and the choice, or the unit it targets)
 * @param {import("../types").Army} army
 */
export function renderCommandAbilities(army) {
  return renderAbilities(
    army,
    COMMAND_BUFFS,
    "Command Abilities",
    "Record a passed test or an item used: the effect shows on the unit until it ends.",
    itemBuffs,
  );
}

/**
 * Start of Turn: tests and rolls whose result lasts (Stupidity, Drunken…)
 * @param {import("../types").Army} army
 */
export function renderStartOfTurnRolls(army) {
  return renderAbilities(
    army,
    START_OF_TURN_ROLLS,
    "Start of Turn Rolls",
    "Record a failed test or the roll: the effect shows on the unit until it ends.",
  );
}

/**
 * A panel of abilities, each with a control to record its result
 * @param {import("../types").Army} army
 * @param {Record<string, import("../data/buffs.js").Buff>} table
 * @param {string} title
 * @param {string} intro
 * @param {(unit: import("../types").Unit) => [string, import("../data/buffs.js").Buff][]} [extra]
 */
function renderAbilities(army, table, title, intro, extra = () => []) {
  // a joined character's Stupidity is its unit's: one test, on the unit
  const { isJoined, joinedTo } = joinedCharacters(army);
  /** @param {import("../types").Unit} unit @param {string} id */
  const has = (unit, id) =>
    id === "stupidity"
      ? !isJoined(unit.id) &&
        [unit, ...joinedTo(unit.id)].some((m) => hasRule(m, id))
      : hasRule(unit, id);
  // the unit a model's chips are on (a joined character's: its unit's)
  /** @type {Map<string, string>} */
  const hostOf = new Map();
  for (const u of army.units)
    for (const c of joinedTo(u.id)) hostOf.set(c.id, u.id);
  const rows = army.units.flatMap((unit) => [
    ...Object.entries(table)
      .filter(([id]) => has(unit, id))
      .map(([id, buff]) => ({ unit, id, buff })),
    // the unit's items that work the same way
    ...extra(unit).map(([id, buff]) => ({ unit, id, buff })),
  ]);
  if (rows.length === 0) return "";
  const effects = activeEffects();
  return panel(
    "phase",
    title,
    `
      <p class="text-xs text-wh-muted mb-2">${intro}</p>
      <div class="space-y-1">
        ${rows.map(({ unit, id, buff }) => abilityRow(army, unit, id, buff, effects, hostOf.get(unit.id) ?? unit.id)).join("")}
      </div>`,
  );
}

/**
 * What a toggle says: a test failed, an item used, a spell cast, or a test
 * passed
 * @param {string | undefined} test
 * @param {boolean} on
 * @param {boolean} [asleep] the Green Knight's toggle
 */
function toggleLabel(test, on, asleep = false) {
  if (asleep) return on ? "Stays asleep ✗" : "Stays asleep?";
  const [word, mark] =
    test === "failed"
      ? ["Failed", "\u2717"]
      : test === "used"
        ? ["Used", "\u2713"]
        : ["Passed", "\u2713"];
  return on ? `${word} ${mark}` : `${word}?`;
}

/** A roll's result (Drunken, Elemental Winds), not a test passed */
const isRoll = (/** @type {import("../data/buffs.js").Buff} */ b) =>
  Object.values(START_OF_TURN_ROLLS).includes(b);

/**
 * @param {import("../types").Army} army
 * @param {import("../types").Unit} unit
 * @param {string} ruleId
 * @param {import("../data/buffs.js").Buff} buff
 * @param {ActiveEffect[]} effects
 * @param {string} hostId - the unit its chips are on
 */
function abilityRow(army, unit, ruleId, buff, effects, hostId) {
  const name = findRule(ruleId)?.displayName ?? ruleId;
  const current = effects.find(
    (e) =>
      e.source === "ability" &&
      e.ownerId === unit.id &&
      e.name.startsWith(name),
  );
  // the step's own chip, so the Units panel doesn't show it again
  const chip =
    claimChip(hostId, name) ?? plainChip(name, unit.name, plainLabel(unit));
  const base = {
    source: "ability",
    ownerId: unit.id,
    until: buff.until,
    ...(buff.moves ? { moves: true } : {}),
  };
  let control;
  if (buff.target === "other") {
    // the unit it goes on
    control = `<select data-effect-target='${escapeAttr(JSON.stringify({ ...base, name, effect: buff.effect }))}' aria-label="${escapeAttr(name)}: target unit"
      class="bg-wh-card border border-wh-border text-wh-text rounded px-1 py-0.5 text-xs max-w-[12rem]">
      <option value="">Not used</option>
      ${army.units
        .filter((u) => buff.targets !== "monster" || isMonster(u))
        .map(
          (u) =>
            `<option value="${u.id}" ${current?.unitId === u.id ? "selected" : ""}>${plainLabel(u)}</option>`,
        )
        .join("")}
    </select>`;
  } else if (buff.choices) {
    control = `<select data-effect-choice='${escapeAttr(JSON.stringify({ ...base, name, unitId: unit.id, choices: buff.choices }))}' aria-label="${escapeAttr(name)}: bonus"
      class="bg-wh-card border border-wh-border text-wh-text rounded px-1 py-0.5 text-xs max-w-[12rem]">
      <option value="">${buff.test === "failed" || isRoll(buff) ? "No effect" : "Not passed"}</option>
      ${buff.choices
        .map(
          ([choice], i) =>
            `<option value="${i}" ${current?.name === `${name} (${choice})` ? "selected" : ""}>${choice}</option>`,
        )
        .join("")}
    </select>`;
  } else {
    const on = Boolean(current);
    control = `<button type="button" data-effect-toggle='${escapeAttr(JSON.stringify({ ...base, name, unitId: unit.id, effect: buff.effect }))}' aria-pressed="${on}"
      class="px-2 h-6 rounded border text-[11px] ${on ? (buff.test === "failed" ? "border-wh-red text-wh-red bg-wh-red/10" : "border-wh-phase-movement text-wh-phase-movement bg-wh-phase-movement/10") : "border-wh-border text-wh-muted hover:border-wh-accent"}">${toggleLabel(buff.test, on, buff.asleep)}</button>`;
  }
  return `
    <div class="p-2 rounded bg-wh-card text-sm">
      <div class="flex justify-between items-center gap-2 flex-wrap">
        <span class="text-wh-text">${unitLabel(unit)}${roleIcons(unit)}</span>
        ${control}
      </div>
      <div class="flex flex-wrap gap-1 mt-1">${chip ? renderChip(chip) : name}</div>
      ${current ? effectLines([current]) : ""}
    </div>`;
}

/**
 * A spell's control on your casting step: cast on itself, or on a unit
 * @param {import("../types").Army} army
 * @param {import("../types").Unit} caster
 * @param {{ name: string, effect?: string | null, range?: string | null }} spell
 * @param {"turn" | "next-start" | "dispelled"} until
 */
export function spellCastControl(army, caster, spell, until) {
  const effects = activeEffects();
  const current = effects.find(
    (e) =>
      e.source === "spell" && e.ownerId === caster.id && e.name === spell.name,
  );
  const base = {
    source: "spell",
    ownerId: caster.id,
    name: spell.name,
    effect: shortEffect(spell.effect ?? ""),
    until,
    ...(spellMoves(spell.name) ? { moves: true } : {}),
  };
  // on the caster and their unit
  const onSelf = /^self$/i.test(spell.range ?? "");
  if (onSelf) {
    const on = Boolean(current);
    return `<button type="button" data-effect-toggle='${escapeAttr(JSON.stringify({ ...base, unitId: caster.id }))}' aria-pressed="${on}"
      class="px-2 h-6 rounded border text-[11px] ${on ? "border-wh-magic text-wh-magic bg-wh-magic/10" : "border-wh-border text-wh-muted hover:border-wh-magic"}">${on ? "Cast ✓" : "Cast?"}</button>`;
  }
  return `<select data-effect-target='${escapeAttr(JSON.stringify(base))}' aria-label="${escapeAttr(spell.name)}: cast on"
    class="bg-wh-card border border-wh-border text-wh-text rounded px-1 py-0.5 text-[11px] max-w-[11rem]">
    <option value="">Not cast</option>
    ${army.units
      .map(
        (u) =>
          `<option value="${u.id}" ${current?.unitId === u.id ? "selected" : ""}>Cast on ${plainLabel(u)}</option>`,
      )
      .join("")}
  </select>`;
}

/**
 * A spell's effect without its duration ("Until your next Start of Turn: …")
 * @param {string} text
 */
function shortEffect(text) {
  return text
    .replace(/^\s*remains in play\.\s*/i, "")
    .replace(/^\s*until your next start of turn:\s*/i, "")
    .trim();
}

/**
 * The controls: record, choose, target or end an effect, then redraw
 * @param {() => void} rerender
 */
export function bindEffectControls(rerender) {
  const parse = (/** @type {string | undefined} */ s) => JSON.parse(s ?? "{}");
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-effect-toggle]")
  ).forEach((btn) =>
    btn.addEventListener("click", () => {
      const e = parse(btn.dataset.effectToggle);
      const id = `${e.source}:${e.ownerId}:${e.name}`;
      if (activeEffects().some((x) => x.id === id)) endEffect(id);
      else addEffect(e);
      rerender();
    }),
  );
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-effect-target]")
  ).forEach((sel) =>
    sel.addEventListener("change", () => {
      const e = parse(sel.dataset.effectTarget);
      if (sel.value) addEffect({ ...e, unitId: sel.value });
      else endEffect(`${e.source}:${e.ownerId}:${e.name}`);
      rerender();
    }),
  );
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-effect-choice]")
  ).forEach((sel) =>
    sel.addEventListener("change", () => {
      const e = parse(sel.dataset.effectChoice);
      // one choice at a time: clear the earlier one
      saveActiveEffects(
        activeEffects().filter(
          (x) => !(x.ownerId === e.ownerId && x.name.startsWith(e.name)),
        ),
      );
      const choice = e.choices[Number(sel.value)];
      if (sel.value !== "" && choice)
        addEffect({
          source: e.source,
          ownerId: e.ownerId,
          unitId: e.unitId,
          until: e.until,
          name: `${e.name} (${choice[0]})`,
          effect: choice[1],
          ...(choice[2]?.moves ? { moves: true } : {}),
        });
      rerender();
    }),
  );
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-effect-end]")
  ).forEach((btn) =>
    btn.addEventListener("click", () => {
      endEffect(/** @type {string} */ (btn.dataset.effectEnd));
      rerender();
    }),
  );
}

const escapeAttr = (/** @type {string} */ s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
