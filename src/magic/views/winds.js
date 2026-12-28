/**
 * The Winds of Magic: your ploys, or your Wizards' Channelling dice, to
 * add before the game and to spend in it. On their own setup screen, and on
 * the sheet of what the army has left to spend
 */
import {
  phaseNow,
  ploysLeft,
  ploysToDraw,
  ployUsedNow,
  usesPloys,
} from "../../core/rules/ploys.js";
import { channellers } from "../../core/rules/spendables.js";
import {
  labelOf,
  spendHeading,
  spendRow,
} from "../../core/views/spend-control.js";
import { PLOYS, PLOYS_DRAWN } from "../../data/ploys.js";
import { dataOf } from "../../dom.js";
import { currentGame, saveChannelling, savePloys } from "../../state.js";
import { plainLabel } from "../../utils/unit-name.js";
import { control, counter } from "../../widgets/blocks.js";
import { channellingDice } from "./wizardry.js";

/** @typedef {import("../../state.js").GameState} GameState */

/**
 * Each Wizard's pool of Channelling dice
 * @param {ReturnType<typeof channellers>} pools
 * @param {boolean} setup
 */
function channellingHtml(pools, setup) {
  if (!pools.length) return "";
  const rows = pools.map(({ unit, dice }) =>
    spendRow(
      labelOf(unit),
      `Level ${unit.wizardLevel} · roll ${channellingDice(unit.wizardLevel ?? 0)}${setup ? "" : " before the game"}`,
      counter({
        label: "",
        value: dice,
        minus: { dice: unit.id, by: "-1" },
        plus: { dice: unit.id, by: "1" },
        aria: {
          minus: `${plainLabel(unit)}: spend a die`,
          plus: `${plainLabel(unit)}: one more die`,
        },
      }),
    ),
  );
  return `${spendHeading("&#127922; Channelling dice")}${rows.join("")}
    <p class="text-xs text-wh-muted mt-2"><b class="text-wh-accent">1 die</b>: another D6 to cast or dispel, without the lowest; or +D6" to a spell's or your dispel range; or re-roll a spell as you generate them. <b class="text-wh-accent">2 dice</b>: re-roll a failed roll, but not a miscast.</p>`;
}

/**
 * A ploy you drew, with its button: to remove it in the setup, to use it
 * in the game
 * @param {import("../../state/types").DrawnPloy} drawn
 * @param {number} i - its place among them
 * @param {boolean} setup
 */
function ployRow({ roll, used }, i, setup) {
  const ploy = PLOYS.find((p) => p.roll === roll);
  if (!ploy) return "";
  const { name, text } = ploy;
  return spendRow(
    used ? `<s class="text-wh-muted">${name}</s>` : name,
    used ? `used in round ${used.round}` : text,
    control(
      setup
        ? {
            label: "&#10005;",
            data: { ploy: `${i}`, ployDo: "remove" },
            title: `Remove ${name}`,
          }
        : {
            label: used ? "Used \u2713" : "Use",
            data: { ploy: `${i}`, ployDo: "use" },
            pressed: Boolean(used),
            look: "good",
            title: used ? `${name}: not used after all` : `Use ${name}`,
          },
    ),
  );
}

/**
 * Your ploys, and a list to add one
 * @param {GameState} game
 * @param {boolean} setup - before the game: none to use yet
 */
function ploysHtml(game, setup) {
  if (!usesPloys(game)) return "";
  const rows = game.ploys.map((p, i) => ployRow(p, i, setup));
  const toDraw = ploysToDraw(game);
  const add = toDraw.length
    ? `<div class="mt-2 text-xs">${control({
        label: "Add a ploy you drew",
        face: `Add ploy ${game.ploys.length + 1} of ${PLOYS_DRAWN}`,
        data: { ployDraw: "" },
        options: [
          { value: "", label: "Which ploy did you draw, or roll on 2D6?" },
          ...toDraw.map((p) => ({
            value: `${p.roll}`,
            label: `${p.roll} ${p.name}`,
          })),
        ],
      })}</div>`
    : "";
  const note =
    !setup && ployUsedNow(game)
      ? `<b class="text-wh-accent">You've used your ploy for this phase.</b>`
      : "You can use one ploy a phase, in either player's turn.";
  return `${spendHeading(`&#127183; Ploys${setup ? "" : ` (${ploysLeft(game)} left)`}`)}${rows.join("")}${add}
    <p class="text-xs text-wh-muted mt-2">${note}</p>`;
}

/**
 * What the game uses of the two; "" if neither
 * @param {import("../../types").Army} army
 * @param {GameState} game
 * @param {{ setup?: boolean }} [opts]
 */
export const windsHtml = (army, game, { setup = false } = {}) =>
  ploysHtml(game, setup) + channellingHtml(channellers(army, game), setup);

/**
 * Record its buttons and its list
 * @param {HTMLElement} el - it's drawn in this
 * @param {() => void} redraw - after a change
 */
export function bindWinds(el, redraw) {
  el.addEventListener("click", (e) => {
    const btn = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (e.target).closest("[data-ploy], [data-dice]")
    );
    if (!btn) return;
    if (btn.dataset.ploy)
      recordPloy(Number(btn.dataset.ploy), dataOf(btn, "ployDo"));
    else {
      const id = dataOf(btn, "dice");
      const left = currentGame().channelling[id] ?? 0;
      saveChannelling(id, Math.max(0, left + Number(dataOf(btn, "by"))));
    }
    redraw();
  });
  // adding a ploy: a list, so a change, not a click
  el.addEventListener("change", (e) => {
    const list = /** @type {HTMLSelectElement} */ (e.target);
    if (!list.matches("[data-ploy-draw]") || !list.value) return;
    savePloys([...currentGame().ploys, { roll: Number(list.value) }]);
    redraw();
  });
}

/**
 * Use a ploy, or take that back; or remove one added by mistake
 * @param {number} i - which of those drawn
 * @param {string} what
 */
function recordPloy(i, what) {
  const game = currentGame();
  savePloys(
    what === "remove"
      ? game.ploys.filter((_, n) => n !== i)
      : game.ploys.map((p, n) => {
          if (n !== i) return p;
          return p.used ? { roll: p.roll } : { ...p, used: phaseNow(game) };
        }),
  );
}
