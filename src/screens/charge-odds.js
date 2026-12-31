/**
 * Charge odds: an opponent's list beside your army, one unit of each, and
 * the chance that a charge between them wins. Your choices here last only
 * while the screen is open, and change nothing in your game
 */
import { byId, dataOf, find } from "../dom.js";
import { oddsFrame, oddsParts } from "../fight/views/odds-view.js";
import { choicesFor, matchup, startingChoice } from "../fight/rules/matchup.js";
import { ownGame } from "../fight/rules/own-game.js";
import { navigate } from "../navigate.js";
import { loadOpponent, removeOpponent, saveOpponent } from "../opponent.js";
import { currentGame } from "../state.js";
import { backHeader, screenFrame, screenTitle } from "../widgets/screen.js";
import { getApp, renderScreen } from "./_app.js";
import { bindUpload, renderUploadSection } from "./upload.js";

/** @typedef {import("../types").Army} Army */
/** @typedef {import("../fight/types").Choice} Choice */

/**
 * The fight being set up
 * @typedef {{
 *   armies: [Army, Army],
 *   games: [import("../state.js").GameState, import("../state.js").GameState],
 *   choices: [Choice, Choice],
 *   charge: import("../fight/types").Charge,
 *   answer: import("../fight/views/odds-view.js").Answer,
 * }} Setup
 */

/** @param {string} main */
function draw(main) {
  getApp().innerHTML = screenFrame({
    header: backHeader("Charge odds"),
    main,
    mainClass: "flex-1 py-4 max-w-2xl mx-auto w-full",
  });
  byId("back-btn").addEventListener("click", () => navigate("/army"));
}

/** @param {Army} army - yours */
export async function renderChargeOddsScreen(army) {
  renderScreen(() =>
    draw(`<p id="odds-loading" class="px-4 text-wh-muted">Loading…</p>`),
  );
  const theirs = await loadOpponent();
  // another screen was opened meanwhile
  if (!document.getElementById("odds-loading")) return;
  if (theirs) setUp(army, theirs);
  else askForList(army);
}

/** The upload box, for the opponent's list @param {Army} army */
function askForList(army) {
  renderScreen(() => {
    draw(
      `<div class="px-4">${renderUploadSection("Add your opponent's army list to see the odds of a charge between one of your units and one of theirs.")}</div>`,
    );
    bindUpload(async (file) => setUp(army, await saveOpponent(file)));
  });
}

/** @param {Army} yours @param {Army} theirs */
function setUp(yours, theirs) {
  renderScreen(() => {
    draw(`
      <div class="px-4 flex justify-between items-start gap-3">${screenTitle("One charge, one round", "The first round of combat, after the charge makes contact with the enemy's front.")}
        <button type="button" id="change-opponent-btn" class="shrink-0 text-xs text-wh-muted border border-wh-border rounded px-2 py-1 hover:text-wh-text hover:border-wh-accent">Change opponent</button></div>
      ${oddsFrame()}`);
    byId("change-opponent-btn").addEventListener("click", () => {
      removeOpponent();
      askForList(yours);
    });
  });
  const games = /** @type {Setup["games"]} */ ([currentGame(), ownGame({})]);
  drawFight({
    armies: [yours, theirs],
    games,
    choices: [
      startingChoice(yours, yours.units[0], games[0]),
      startingChoice(theirs, theirs.units[0], games[1]),
    ],
    charge: { charger: 0, inches: 3 },
    answer: "none",
  });
}

/** Whoever each side sends (or retires) to a challenge, as answered
 * @param {Setup} setup @param {Setup["answer"]} answer @returns {Setup} */
function answered(setup, answer) {
  const { armies, choices } = setup;
  const first = (/** @type {0 | 1} */ n) =>
    choicesFor(armies[n], choices[n], 0).duellists[0]?.id ?? null;
  const retires = (/** @type {0 | 1} */ n) =>
    choicesFor(armies[n], choices[n], 0).mayRetire[0]?.id ?? null;
  const sent = answer === "accepted";
  const refused = answer === "refused";
  // the enemy refuses, unless only you can
  const theirs = refused ? retires(1) : null;
  return {
    ...setup,
    answer,
    choices: [
      {
        ...choices[0],
        duellist: sent ? first(0) : null,
        retired: refused && !theirs ? retires(0) : null,
      },
      {
        ...choices[1],
        duellist: sent ? first(1) : null,
        retired: theirs,
      },
    ],
  };
}

/** @param {Setup} setup @param {0 | 1} n @param {Partial<Choice>} changes
 * @returns {Setup} */
const withChoice = (setup, n, changes) => ({
  ...setup,
  choices: /** @type {Setup["choices"]} */ (
    setup.choices.map((c, k) => (k === n ? { ...c, ...changes } : c))
  ),
});

/** A control's own data-* attributes, as a selector @param {Element} el */
const hooksOf = (el) =>
  [...el.attributes]
    .filter((a) => a.name.startsWith("data-"))
    .map((a) => `[${a.name}="${a.value.replace(/["\\]/g, "\\$&")}"]`)
    .join("");

/** Where a control is, to find it when it's drawn again @param {Element} el */
function placeOf(el) {
  const counter = el.closest("[data-counter]");
  return `${counter ? `${hooksOf(counter)} ` : ""}${hooksOf(el)}`;
}

/** The two units and their odds, drawn afresh with each choice
 * @param {Setup} setup */
function drawFight(setup) {
  const { armies, choices, charge, answer } = setup;
  const { sides, odds } = matchup(armies, choices, charge);
  const view = (/** @type {0 | 1} */ n) => ({
    army: armies[n],
    choice: choices[n],
    options: choicesFor(
      armies[n],
      choices[n],
      charge.charger === n ? charge.inches : 0,
    ),
    made: sides[n],
  });
  const parts = oddsParts([view(0), view(1)], {
    charge,
    answer,
    odds,
  });
  const controls = byId("odds-setup");
  const active = document.activeElement;
  const focused = active && controls.contains(active) ? placeOf(active) : "";
  controls.innerHTML = parts.setup;
  find(document, "[data-odds]").innerHTML = parts.odds;
  byId("odds-left-out").innerHTML = parts.leftOut;
  bindFight(setup, sides);
  if (focused)
    /** @type {HTMLElement | null} */ (
      controls.querySelector(focused)
    )?.focus();
}

/**
 * @param {Setup} setup
 * @param {HTMLSelectElement} select
 * @returns {Setup}
 */
function picked(setup, select) {
  const n = dataOf(select, "side") === "0" ? 0 : 1;
  const { value } = select;
  switch (dataOf(select, "pick")) {
    case "unit": {
      const army = setup.armies[n];
      const unit = army.units.find((u) => u.id === value) ?? army.units[0];
      const choice = startingChoice(army, unit, setup.games[n]);
      return answered(withChoice(setup, n, choice), "none");
    }
    case "charWeapon": {
      const { charWeapons } = setup.choices[n];
      const own = { ...charWeapons, [dataOf(select, "of")]: value };
      return withChoice(setup, n, { charWeapons: own });
    }
    case "mode":
      return withChoice(setup, n, { mode: value, width: null, contact: null });
    case "retired": {
      // one side refuses: the other's stay
      const other = withChoice(setup, n ? 0 : 1, { retired: null });
      return withChoice(other, n, { retired: value || null });
    }
    case "duellist":
      return withChoice(setup, n, { duellist: value });
    default:
      return withChoice(setup, n, { weapon: value });
  }
}

/**
 * A number stepped up or down. A new width sets who's in contact afresh
 * @param {Setup} setup
 * @param {ReturnType<typeof matchup>["sides"]} sides
 * @param {HTMLElement} button
 */
function stepped(setup, sides, button) {
  const counter = /** @type {HTMLElement} */ (button.closest("[data-counter]"));
  const [side, what] = dataOf(counter, "counter").split("-");
  const n = side === "0" ? 0 : 1;
  const step = Number(dataOf(button, "step"));
  if (what === "contact") {
    const contact = Math.max(0, sides[n].contact + step);
    return withChoice(setup, n, { contact: Math.min(contact, sides[n].width) });
  }
  const width = Math.max(1, sides[n].width + step);
  return /** @type {Setup} */ ({
    ...setup,
    choices: setup.choices.map((c, k) => ({
      ...c,
      contact: null,
      ...(k === n ? { width } : {}),
    })),
  });
}

/**
 * A button pressed
 * @param {Setup} setup
 * @param {HTMLElement} button
 * @returns {Setup}
 */
function pressed(setup, button) {
  const { side, charger, inches, challenge, near } = button.dataset;
  if (charger)
    return {
      ...setup,
      charge: { ...setup.charge, charger: charger === "0" ? 0 : 1 },
    };
  if (inches)
    return {
      ...setup,
      charge: {
        ...setup.charge,
        inches: /** @type {1 | 2 | 3} */ (Number(inches)),
      },
    };
  if (challenge)
    return answered(setup, /** @type {Setup["answer"]} */ (challenge));
  const n = side === "0" ? 0 : 1;
  const choice = setup.choices[n];
  if (near === "bsbNear" || near === "generalNear")
    return withChoice(setup, n, { [near]: !choice[near] });
  const id = dataOf(button, "char");
  const charIds = choice.charIds.includes(id)
    ? choice.charIds.filter((c) => c !== id)
    : [...choice.charIds, id];
  return answered(withChoice(setup, n, { charIds, contact: null }), "none");
}

/**
 * @param {Setup} setup
 * @param {ReturnType<typeof matchup>["sides"]} sides
 */
function bindFight(setup, sides) {
  const root = byId("odds-setup");
  for (const select of root.querySelectorAll("select"))
    select.addEventListener("change", () => drawFight(picked(setup, select)));
  for (const button of root.querySelectorAll("button")) {
    button.addEventListener("click", () =>
      drawFight(
        button.dataset.step
          ? stepped(setup, sides, button)
          : pressed(setup, button),
      ),
    );
  }
}
