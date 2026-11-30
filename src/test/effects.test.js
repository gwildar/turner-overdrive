import { describe, it, expect, beforeEach } from "vitest";
import {
  isActive,
  addEffect,
  activeEffects,
  spellCastControl,
} from "../context/effects.js";
import { spellDuration } from "../data/buffs.js";
import {
  saveRound,
  saveIsOpponentTurn,
  saveFirstTurn,
  savePhaseIndex,
  saveCharacterAssignments,
} from "../state.js";
import { renderGameScreen } from "../screens/game.js";
import { getAllSubPhases } from "../phases.js";
import { getApp, loadArmy, startGame } from "./helpers.js";

const all = getAllSubPhases();
const at = (round, opponent) => {
  saveRound(round);
  saveIsOpponentTurn(opponent);
};

beforeEach(() => localStorage.clear());

describe("how long an effect lasts", () => {
  const e = (until) => ({ until, round: 2 });
  it("until the end of the turn: your turn only", () => {
    saveFirstTurn("you");
    at(2, false);
    expect(isActive(e("turn"))).toBe(true);
    at(2, true);
    expect(isActive(e("turn"))).toBe(false);
  });
  it("until your next Start of Turn, going first: through their turn", () => {
    saveFirstTurn("you");
    at(2, true);
    expect(isActive(e("next-start"))).toBe(true);
    at(3, false);
    expect(isActive(e("next-start"))).toBe(false);
  });
  it("until your next Start of Turn, going second: their next turn", () => {
    saveFirstTurn("opponent");
    at(2, true); // their turn before yours
    expect(isActive(e("next-start"))).toBe(false);
    at(3, true); // their turn after yours
    expect(isActive(e("next-start"))).toBe(true);
    at(3, false);
    expect(isActive(e("next-start"))).toBe(false);
  });
  it("Remains in Play: until ended", () => {
    at(5, true);
    expect(isActive(e("dispelled"))).toBe(true);
  });
});

it("a spell's duration comes from its text", () => {
  expect(spellDuration("Until your next Start of Turn: 5+ Ward.")).toBe(
    "next-start",
  );
  expect(spellDuration('Remains in Play. 5" template…')).toBe("dispelled");
  expect(spellDuration("Friendly unit may move again.")).toBeNull();
});

it("a self-only enchantment is cast with one tap; others pick a unit", () => {
  const army = loadArmy("bretonnian-exiles");
  const wizard = army.units.find((u) => u.isCaster);
  expect(
    spellCastControl(
      army,
      wizard,
      {
        name: "Oaken Shield",
        effect:
          "Until your next Start of Turn: the caster and their unit 5+ Ward.",
        range: "Self",
      },
      "next-start",
    ),
  ).toContain("data-effect-toggle");
  expect(
    spellCastControl(
      army,
      wizard,
      {
        name: "Wings",
        effect: "Until your next Start of Turn: target gains Fly.",
        range: '18"',
      },
      "next-start",
    ),
  ).toContain("data-effect-target");
});

it("Eternal Taskmaster: recorded on Command, shown on its combat card, ended with ✕", () => {
  saveCharacterAssignments({});
  const army = loadArmy("mc-skeleton-horde");
  startGame(army);
  saveFirstTurn("you");
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
  renderGameScreen(army);
  const toggle = [...getApp().querySelectorAll("[data-effect-toggle]")].find(
    (b) => b.dataset.effectToggle.includes("Eternal Taskmaster"),
  );
  expect(toggle).toBeTruthy();
  toggle.click();
  expect(activeEffects().map((e) => e.name)).toContain("Eternal Taskmaster");

  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Eternal Taskmaster:");
  expect(getApp().textContent).toContain("Hatred");
  getApp().querySelector("[data-effect-end]").click();
  expect(activeEffects()).toEqual([]);
});

it("an effect is recorded once per source", () => {
  addEffect({
    source: "spell",
    ownerId: "w",
    unitId: "a",
    name: "Oaken Shield",
    effect: "5+ Ward",
    until: "next-start",
  });
  addEffect({
    source: "spell",
    ownerId: "w",
    unitId: "b",
    name: "Oaken Shield",
    effect: "5+ Ward",
    until: "next-start",
  });
  expect(activeEffects().map((e) => e.unitId)).toEqual(["b"]);
});

it("Stupidity failed on Start of Turn shows on the unit's Movement row", () => {
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  saveFirstTurn("you");
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "start-of-turn"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Start of Turn Rolls");
  const toggle = [...getApp().querySelectorAll("[data-effect-toggle]")].find(
    (b) => b.dataset.effectToggle.includes("Stupidity"),
  );
  expect(toggle.textContent).toContain("Failed?");
  toggle.click();
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "remaining-moves"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Stupidity:");
  expect(getApp().textContent).toContain("Can't move");
});

describe("the gaps", () => {
  it("an item used on the Command step that lasts is a Command ability", async () => {
    const { itemBuffs } = await import("../data/buffs.js");
    const unit = {
      magicItems: [
        {
          name: "Test Charm",
          effect:
            "Single use. During the Command sub-phase, make a Leadership test. If passed, until your next Start of Turn sub-phase, this character and their unit gains +D3 WS (max 10).",
        },
      ],
    };
    const [[name, buff]] = itemBuffs(unit);
    expect(name).toBe("Test Charm");
    expect(buff.test).toBe("used");
    expect(buff.effect).toMatch(/^Make a Leadership test/);
  });

  it("Blessings of Khaine (Renegade): a Command ability with its bonus", () => {
    saveCharacterAssignments({});
    const army = loadArmy("dark-elves");
    army.units[0].specialRules = [
      ...(army.units[0].specialRules ?? []),
      {
        id: "blessings of khaine-renegade",
        displayName: "Blessings of Khaine",
      },
    ];
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
    renderGameScreen(army);
    const sel = [
      ...getApp().querySelectorAll("select[data-effect-choice]"),
    ].find((el) => el.textContent.includes("Bloodshield of Khaine"));
    expect(sel).toBeTruthy();
  });

  it("a Wight Lord BSB's 🚩 is the Wight Banner", async () => {
    const { installInfoModal } = await import("../context/chips.js");
    installInfoModal();
    saveCharacterAssignments({});
    const army = loadArmy("bretonnia");
    const bsb = army.units.find((u) => u.isBSB);
    bsb.specialRules = [
      ...(bsb.specialRules ?? []),
      { id: "wight banner", displayName: "Wight Banner" },
    ];
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army);
    const flag = getApp().querySelector('[data-info="aid:hold-your-ground"]');
    flag.click();
    expect(document.getElementById("info-sheet").textContent).toContain(
      "Wight Banner",
    );
    document.getElementById("info-sheet").remove();
  });

  it("Troll units show 🧌 with the Troll Hag's Ld when it's better", () => {
    saveCharacterAssignments({});
    const army = loadArmy("trolls");
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "rally"));
    renderGameScreen(army);
    const trollLd = [...getApp().querySelectorAll("[data-info]")].filter((b) =>
      /\u{1F9CC}/u.test(b.textContent),
    );
    expect(trollLd.length).toBeGreaterThan(0);
  });
});
