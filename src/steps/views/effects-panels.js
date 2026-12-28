/**
 * The panels that start effects: Start of Turn rolls and Command abilities
 * (a toggle per ability); their buttons, and a spell's Cast control, record
 * the effect (core/rules/effects.js) and redraw
 */
import { currentGame } from "../../state.js";
import { saveActiveEffects } from "../../state.js";

import {
  COMMAND_BUFFS,
  START_OF_TURN_ROLLS,
  itemBuffs,
} from "../../data/buffs.js";
import { hasRule, isRule } from "../../utils/rules.js";
import { rowOf } from "../../core/views/row-view.js";
import { renderPanel } from "../../widgets/render.js";
import { plainLabel } from "../../utils/unit-name.js";
import { joinedCharacters } from "../../core/rules/characters.js";
import { findRule } from "../../data/special-rules.js";
import { plainChip } from "../../core/rules/step-chips.js";
import { targetLines } from "../../core/views/target-line.js";
import { gazeControl } from "../../core/views/gaze-control.js";
import { GAZE } from "../../core/rules/table-rolls.js";
import { spendablesOf } from "../../core/rules/spendables.js";
import { useControl, usedText } from "../../core/views/spend-control.js";
import { claimChip } from "../../core/views/chip-coverage.js";

import {
  activeEffects,
  isActive,
  withEffect,
  withoutEffect,
  isMonster,
} from "../../core/rules/effects.js";

/** @typedef {import("../../state.js").ActiveEffect} ActiveEffect */

/**
 * The Command step: each ability that lasts beyond it, with a control to
 * record the Leadership test (and the choice, or the unit it targets)
 * @param {import("../../types").Army} army
 */
function commandAbilitiesView(army) {
  const view = abilitiesView(
    army,
    COMMAND_BUFFS,
    {
      title: "Command Abilities",
      intro:
        "Record a passed test or an item used: the effect shows on the unit until it ends.",
    },
    itemBuffs,
  );
  const gazes = gazeRowsOf(army);
  if (!gazes.length) return view;
  return {
    colour: /** @type {const} */ ("phase"),
    title: "Command Abilities",
    ...view,
    rows: [...(view?.rows ?? []), ...gazes],
  };
}

/**
 * A row for each character who may roll on the Gaze of the Gods table: what
 * they roll, and the results they have
 * @param {import("../../types").Army} army
 */
function gazeRowsOf(army) {
  const effects = activeEffects(currentGame());
  const hostOf = hostsOf(
    army,
    joinedCharacters(army, {}, currentGame()).joinedTo,
  );
  return army.units
    .filter((u) => hasRule(u, GAZE))
    .map((unit) => {
      const on = effects.filter((e) => e.gaze && e.unitId === unit.id);
      const chip = abilityChip(
        unit,
        "Gaze of the Gods",
        hostOf.get(unit.id) ?? unit.id,
      );
      return rowOf(unit, {
        chips: chip ? [chip] : [],
        bands: [
          {
            kind: "controls",
            controls: [gazeControl(unit.id, "Rolled?")],
            lines: [],
          },
          ...(on.length
            ? [{ kind: /** @type {const} */ ("effects"), effects: on }]
            : []),
        ],
      });
    });
}

/**
 * The step's own chip for an ability, so the Units panel doesn't show it
 * again
 * @param {import("../../types").Unit} unit
 * @param {string} name
 * @param {string} hostId - the unit its chips are on
 */
const abilityChip = (unit, name, hostId) =>
  claimChip(hostId, name) ??
  plainChip(name, {
    owner: unit.name,
    label: plainLabel(unit),
    version: unit.rulesVersion,
  });

/**
 * Start of Turn: tests and rolls whose result lasts (Stupidity, Drunken…)
 * @param {import("../../types").Army} army
 */
export function startOfTurnRollsView(army) {
  return abilitiesView(army, START_OF_TURN_ROLLS, {
    title: "Start of Turn Rolls",
    intro:
      "Record a failed test or the roll: the effect shows on the unit until it ends.",
  });
}

/** @param {import("../../types").Army} army */
export const renderCommandAbilities = (army) =>
  renderPanel(commandAbilitiesView(army));

/** @param {import("../../types").Army} army */
export const renderStartOfTurnRolls = (army) =>
  renderPanel(startOfTurnRollsView(army));

/**
 * The unit each joined character's chips are on
 * @param {import("../../types").Army} army
 * @param {(hostId: string) => import("../../types").Unit[]} joinedTo
 */
const hostsOf = (army, joinedTo) =>
  new Map(army.units.flatMap((u) => joinedTo(u.id).map((c) => [c.id, u.id])));

/**
 * A panel of abilities, each with a control to record its result
 * @param {import("../../types").Army} army
 * @param {Record<string, import("../../data/buffs.js").Buff>} table
 * @param {{ title: string, intro: string }} heading
 * @param {(unit: import("../../types").Unit) => [string, import("../../data/buffs.js").Buff][]} [extra]
 * @returns {import("../../widgets/types").PanelView | null}
 */
function abilitiesView(army, table, { title, intro }, extra = () => []) {
  const game = currentGame();
  // a joined character's Stupidity is its unit's: one test, on the unit
  const { isJoined, joinedTo } = joinedCharacters(army, {}, game);
  /** @param {import("../../types").Unit} unit @param {string} id */
  const has = (unit, id) =>
    id === "stupidity"
      ? !isJoined(unit.id) &&
        [unit, ...joinedTo(unit.id)].some((m) => hasRule(m, id))
      : hasRule(unit, id) &&
        // a rules version's own entry takes the place of the one of its name
        !unit.specialRules?.some(
          (r) => r.id && r.id !== id && table[r.id] && isRule(r, id),
        );
  const hostOf = hostsOf(army, joinedTo);
  const rows = army.units.flatMap((unit) => [
    ...Object.entries(table)
      .filter(([id]) => has(unit, id))
      .map(([id, buff]) => ({ unit, id, buff })),
    // the unit's items that work the same way
    ...extra(unit).map(([id, buff]) => ({ unit, id, buff })),
  ]);
  if (rows.length === 0) return null;
  const effects = activeEffects(game);
  return {
    colour: "phase",
    title,
    intro: `<p class="text-xs text-wh-muted">${intro}</p>`,
    rows: rows.map(({ unit, id, buff }) =>
      abilityRow(army, unit, [id, buff], {
        effects,
        hostId: hostOf.get(unit.id) ?? unit.id,
      }),
    ),
  };
}

/**
 * What a control says: a test failed, an item used, a roll made, or a test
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
        : test === "rolled"
          ? ["Rolled", "\u2713"]
          : ["Passed", "\u2713"];
  return on ? `${word} ${mark}` : `${word}?`;
}

/** A roll's result (Drunken, Elemental Winds), not a test passed */
const isRoll = (/** @type {import("../../data/buffs.js").Buff} */ b) =>
  Object.values(START_OF_TURN_ROLLS).includes(b);

/**
 * An ability's control: the unit it targets, the bonus it chose, or a
 * toggle for a test passed (or failed)
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {import("../../data/buffs.js").Buff} buff
 * @param {object} p
 * @param {string} p.name - the ability's
 * @param {object} p.base - what every effect it records has
 * @param {ActiveEffect | undefined} p.current - its effect now
 * @returns {import("../../widgets/types").Control}
 */
function abilityControl(army, unit, buff, { name, base, current }) {
  const on = Boolean(current);
  // a list's button, as a toggle looks
  const choice = {
    face: toggleLabel(isRoll(buff) ? "rolled" : buff.test, on),
    pressed: on,
    look: /** @type {const} */ ("good"),
  };
  if (buff.target === "other") {
    // the unit it goes on
    return {
      ...choice,
      label: `${name}: target unit`,
      data: {
        effectTarget: JSON.stringify({ ...base, name, effect: buff.effect }),
      },
      options: [
        { value: "", label: "Not used" },
        ...army.units
          .filter((u) => buff.targets !== "monster" || isMonster(u))
          .map((u) => ({
            value: u.id,
            label: plainLabel(u),
            selected: current?.unitId === u.id,
          })),
      ],
    };
  } else if (buff.choices) {
    const choices = buff.choices;
    return {
      ...choice,
      label: `${name}: bonus`,
      data: {
        effectChoice: JSON.stringify({
          ...base,
          name,
          unitId: unit.id,
          choices,
        }),
      },
      options: [
        {
          value: "",
          label:
            buff.test === "failed" || isRoll(buff) ? "No effect" : "Not passed",
        },
        ...choices.map(([choice], i) => ({
          value: String(i),
          label: choice,
          selected: current?.name === `${name} (${choice})`,
        })),
      ],
    };
  } else {
    return {
      label: toggleLabel(buff.test, on, buff.asleep),
      data: {
        effectToggle: JSON.stringify({
          ...base,
          name,
          unitId: unit.id,
          effect: buff.effect,
        }),
      },
      pressed: on,
      look: buff.test === "failed" ? "danger" : "good",
    };
  }
}

/**
 * An ability's controls: its own, and for a test taken once a game, one to
 * say it failed: no effect, but its use is gone. Failed takes the place of
 * Passed; tapped again, it's taken back
 * @param {import("../../widgets/types").Control} control - its own
 * @param {import("../../data/buffs.js").Buff} buff
 * @param {import("../../core/types").Spendable | undefined} uses - its use, if once a game
 * @param {boolean} on - its effect is in play
 * @returns {import("../../widgets/types").Control[]}
 */
function withFailed(control, buff, uses, on) {
  if (!uses || on || buff.test || isRoll(buff)) return [control];
  const failed = uses.used.includes(currentGame().round);
  // used in an earlier turn: nothing left to fail
  if (uses.used.length && !failed) return [control];
  /** @type {import("../../widgets/types").Control} */
  const fail = {
    ...useControl(uses),
    label: toggleLabel("failed", failed),
    look: "danger",
    title: failed
      ? `${uses.name}: not failed after all`
      : `${uses.name}: failed, and used`,
  };
  return failed ? [fail] : [control, fail];
}

/**
 * @param {import("../../types").Army} army
 * @param {import("../../types").Unit} unit
 * @param {[string, import("../../data/buffs.js").Buff]} ability - its rule's id, and its effect
 * @param {{ effects: ActiveEffect[], hostId: string }} at - the effects in
 *   play, and the unit its chips are on
 * @returns {import("../../widgets/types").RowView}
 */
function abilityRow(army, unit, [ruleId, buff], { effects, hostId }) {
  const name = findRule(ruleId, unit.rulesVersion)?.displayName ?? ruleId;
  const current = effects.find(
    (e) =>
      e.source === "ability" &&
      e.ownerId === unit.id &&
      e.name.startsWith(name),
  );
  const chip = abilityChip(unit, name, hostId);
  const base = {
    source: "ability",
    ownerId: unit.id,
    until: buff.until,
    ...(buff.moves ? { moves: true } : {}),
    ...(buff.wholeUnit ? { wholeUnit: true } : {}),
  };
  const control = abilityControl(army, unit, buff, { name, base, current });
  // one with a single use, spent in an earlier turn
  const uses = spendablesOf(unit, currentGame()).find((s) => s.name === name);
  const spent = !current && uses ? usedText(uses) : "";
  return rowOf(unit, {
    chips: chip ? [chip] : [],
    lines: chip ? [] : [{ text: name }],
    bands: [
      {
        kind: "controls",
        controls: withFailed(control, buff, uses, Boolean(current)),
        lines: [
          ...(buff.target === "other" ? targetLines(control) : []),
          ...(spent
            ? [{ text: spent, tint: /** @type {const} */ ("muted") }]
            : []),
        ],
      },
      ...(current
        ? [{ kind: /** @type {const} */ ("effects"), effects: [current] }]
        : []),
    ],
  });
}

/**
 * Who a chosen target's effect is on; one on every unit in its caster's
 * range shows on the caster
 * @param {string} value - a unit's id, or "all"
 * @param {string} ownerId
 */
const targetOf = (value, ownerId) =>
  value === "all" ? { unitId: ownerId, all: true } : { unitId: value };

/**
 * The controls: record, choose, target or end an effect, then redraw
 * @param {() => void} rerender
 */
export function bindEffectControls(rerender) {
  const parse = (/** @type {string | undefined} */ s) => JSON.parse(s ?? "{}");
  // the rules work out the list; the saving is done here
  const live = () => activeEffects(currentGame());
  const addEffect = (/** @type {any} */ e) =>
    saveActiveEffects(withEffect(e, currentGame()));
  const endEffect = (/** @type {string} */ id) =>
    saveActiveEffects(withoutEffect(id, currentGame()));
  /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll("[data-effect-toggle]")
  ).forEach((btn) =>
    btn.addEventListener("click", () => {
      const e = parse(btn.dataset.effectToggle);
      const id = `${e.source}:${e.ownerId}:${e.name}`;
      if (live().some((x) => x.id === id)) endEffect(id);
      else addEffect(e);
      rerender();
    }),
  );
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-effect-target]")
  ).forEach((sel) =>
    sel.addEventListener("change", () => {
      const e = parse(sel.dataset.effectTarget);
      if (sel.value) addEffect({ ...e, ...targetOf(sel.value, e.ownerId) });
      else endEffect(`${e.source}:${e.ownerId}:${e.name}`);
      rerender();
    }),
  );
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("select[data-effect-choice]")
  ).forEach((sel) =>
    sel.addEventListener("change", () => {
      const e = parse(sel.dataset.effectChoice);
      // one choice at a time: clear the earlier one (in play now)
      const game = currentGame();
      saveActiveEffects(
        game.activeEffects.filter(
          (x) =>
            !(
              x.ownerId === e.ownerId &&
              x.name.startsWith(e.name) &&
              isActive(x, game)
            ),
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
          ...(e.wholeUnit || choice[2]?.wholeUnit ? { wholeUnit: true } : {}),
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
