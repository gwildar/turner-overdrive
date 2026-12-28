/**
 * The Gaze of the Gods: the rolls recorded, what they change and for how
 * long, and who may roll in combat
 */
import { describe, it, expect, beforeEach } from "vitest";
import { importArmy, loadStoredArmy } from "../army.js";
import {
  currentGame,
  getActiveEffects,
  saveActiveEffects,
  saveCharacterAssignments,
  saveFirstTurn,
  saveIsOpponentTurn,
  saveRound,
} from "../state.js";
import { withoutEffect } from "../core/rules/effects.js";
import { withGazeRoll } from "../core/rules/table-rolls.js";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import { buildCombatLeadershipData } from "../combat/rules/leadership-data.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { marchLd } from "../movement/rules/march.js";
import {
  renderCommandAbilities,
  startOfTurnRollsView,
} from "../steps/views/effects-panels.js";
import { bindFormationControls } from "../steps/views/formation-controls.js";
import { hasRule } from "../utils/rules.js";
import { defined } from "./typed.js";
import { getApp } from "./helpers.js";
import hordes from "./fixtures/hordes-of-chaos.owb.json";
import wolves from "./fixtures/wolves-of-the-sea.owb.json";
import warriors from "./fixtures/heralds-of-darkness.owb.json";

const army = () => defined(loadStoredArmy());
const unit = (/** @type {string} */ name) =>
  defined(army().units.find((u) => u.name.startsWith(name)));
const roll = (/** @type {string} */ name, /** @type {number[]} */ ...rolls) =>
  rolls.forEach((n) =>
    saveActiveEffects(withGazeRoll(unit(name).id, n, currentGame())),
  );
const card = (/** @type {string} */ name) =>
  defined(
    buildCombatEntries(army(), currentGame()).find((c) =>
      c.unitName.startsWith(name),
    ),
  );
const rider = (/** @type {string} */ name) =>
  /** @type {any} */ (
    defined(card(name).fighters.find((f) => f.role === "rider"))
  );
/** Your turn or theirs, in a round @param {number} r @param {boolean} opp */
const turn = (r, opp) => {
  saveRound(r);
  saveIsOpponentTurn(opp);
};

beforeEach(() => {
  localStorage.clear();
  saveFirstTurn("you");
  turn(1, false);
});

describe("a character's rolls", () => {
  beforeEach(() => importArmy(/** @type {any} */ (wolves)));

  it("4, 5 and 6: WS, A, S and Ld for the game, and twice is twice", () => {
    const before = rider("Chaos Lord");
    const ld = Number(card("Chaos Lord").ld);
    roll("Chaos Lord", 4, 5, 5, 6);
    turn(4, false);
    const now = rider("Chaos Lord");
    expect(Number(now.ws)).toBe(Number(before.ws) + 1);
    expect(Number(now.a)).toBe(Number(before.a) + 2);
    expect(Number(now.s)).toBe(Number(before.s) + 1);
    const max = `${Math.min(10, ld + 1)}`;
    expect(card("Chaos Lord")).toMatchObject({ ld: max, was: { ld: `${ld}` } });
    expect(marchLd(unit("Chaos Lord"), [], currentGame())?.ld).toBe(+max);
    const lead = buildCombatLeadershipData(army(), currentGame());
    expect(lead.rows.find((r) => r.name === "Chaos Lord")?.ld).toBe(max);
  });

  it("2 and 3 end at your next Start of Turn, whoever's turn they came in", () => {
    const t = Number(card("Chaos Lord").t);
    const i = Number(rider("Chaos Lord").i);
    roll("Chaos Lord", 2, 3);
    turn(1, true);
    expect(card("Chaos Lord")).toMatchObject({
      t: `${t + 1}`,
      was: { t: `${t}` },
    });
    expect(Number(rider("Chaos Lord").i)).toBe(i + 1);
    turn(2, false);
    expect(card("Chaos Lord").t).toBe(`${t}`);
    expect(Number(rider("Chaos Lord").i)).toBe(i);
  });

  it("one from the opponent's turn ends in yours, when they go first too", () => {
    saveFirstTurn("opponent");
    const t = card("Chaos Lord").t;
    turn(2, true);
    roll("Chaos Lord", 3);
    expect(card("Chaos Lord").t).not.toBe(t);
    turn(2, false);
    expect(card("Chaos Lord").t).toBe(t);
  });

  it("1: Stupidity, with its test; a second is -1 Ld", () => {
    const ld = Number(card("Chaos Lord").ld);
    roll("Chaos Lord", 1);
    expect(hasRule(unit("Chaos Lord"), "stupidity")).toBe(true);
    expect(card("Chaos Lord").ld).toBe(`${ld}`);
    expect(JSON.stringify(startOfTurnRollsView(army()))).toContain("Stupidity");
    roll("Chaos Lord", 1);
    expect(card("Chaos Lord").ld).toBe(`${ld - 1}`);
  });

  it("each can be taken off on its own", () => {
    const a = Number(rider("Chaos Lord").a);
    roll("Chaos Lord", 5, 5);
    const [first] = getActiveEffects();
    saveActiveEffects(withoutEffect(first.id, currentGame()));
    expect(Number(rider("Chaos Lord").a)).toBe(a + 1);
    roll("Chaos Lord", 5);
    expect(new Set(getActiveEffects().map((e) => e.id)).size).toBe(2);
  });

  it("joined to a unit: theirs alone, on both turns' cards", () => {
    const lord = unit("Chaos Lord");
    const host = unit("Chaos Marauder");
    saveCharacterAssignments({ [lord.id]: host.id });
    const inHost = () =>
      defined(
        buildCombatEntries(army(), currentGame()).find(
          (c) => c.unitId === host.id,
        ),
      );
    const before = inHost();
    roll("Chaos Lord", 3, 5);
    const now = inHost();
    expect(now.t).toBe(before.t);
    expect(Number(now.assignedCharProfiles[0].a)).toBe(
      Number(before.assignedCharProfiles[0].a) + 1,
    );
    const theirs = defined(
      buildDefensiveStatsEntries(army(), currentGame()).find(
        (e) => e.id === host.id,
      ),
    );
    expect(theirs.t).toBe(before.t);
    expect(theirs.chars[0].t).toBe(now.assignedCharProfiles[0].t);
    expect(theirs.chars[0].t).not.toBe(before.assignedCharProfiles[0].t);
  });
});

describe("a unit's roll, for a standard taken (Wolves of the Sea)", () => {
  beforeEach(() => importArmy(/** @type {any} */ (wolves)));

  it("changes its models, not their horses", () => {
    const before = card("Marauder Horseman");
    roll("Marauder Horseman", 3, 5, 6);
    const now = card("Marauder Horseman");
    expect(now.t).toBe(`${Number(before.t) + 1}`);
    expect(now.ld).toBe(`${Number(before.ld) + 1}`);
    now.fighters.forEach((f, i) => {
      const by = f.role === "mount" ? 0 : 1;
      expect(Number(f.a)).toBe(Number(before.fighters[i].a) + by);
    });
    expect(now.fighters.some((f) => f.role === "mount")).toBe(true);
  });

  it("1 on a unit that's already Stupid is -1 Ld", () => {
    const ld = Number(card("Chaos Troll").ld);
    roll("Chaos Troll", 1);
    expect(card("Chaos Troll").ld).toBe(`${ld - 1}`);
  });
});

describe("the buttons", () => {
  const draw = (/** @type {string} */ html) => {
    getApp().innerHTML = html;
    return [
      .../** @type {NodeListOf<HTMLSelectElement>} */ (
        document.querySelectorAll("select[data-gaze-unit]")
      ),
    ];
  };
  const faces = (/** @type {HTMLSelectElement[]} */ all) =>
    new Set(all.map((s) => s.getAttribute("aria-label")?.split(": ")[1]));

  it("combat: characters and units in Wolves of the Sea", () => {
    importArmy(/** @type {any} */ (wolves));
    expect(faces(draw(renderCombatWeaponsContext(army())))).toEqual(
      new Set(["Challenge won?", "Standard taken?"]),
    );
  });

  it("combat: characters alone in Hordes of Chaos, none elsewhere", () => {
    importArmy(/** @type {any} */ (hordes));
    expect(faces(draw(renderCombatWeaponsContext(army())))).toEqual(
      new Set(["Challenge won?"]),
    );
    importArmy(/** @type {any} */ (warriors));
    expect(draw(renderCombatWeaponsContext(army()))).toEqual([]);
  });

  it("Command: those with the rule; choosing a result records it", () => {
    importArmy(/** @type {any} */ (wolves));
    const all = draw(renderCommandAbilities(army()));
    const lord = unit("Chaos Lord").id;
    const ids = all.map((s) => s.dataset.gazeUnit);
    expect(ids).toContain(lord);
    expect(ids).toHaveLength(
      army().units.filter((u) => hasRule(u, "gaze of the gods")).length,
    );
    bindFormationControls(army(), () => {});
    const select = defined(all.find((s) => s.dataset.gazeUnit === lord));
    select.value = "5";
    select.dispatchEvent(new Event("change"));
    expect(getActiveEffects()).toMatchObject([
      { gaze: 5, unitId: lord, name: "Dark Fury", effect: "+1 A" },
    ]);
    expect(renderCommandAbilities(army())).toContain(
      "for the rest of the game",
    );
  });
});
