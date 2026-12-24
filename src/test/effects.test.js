import { defined, testUnit, findAll, partial } from "./typed.js";
import { byId, find } from "../dom.js";
import { addCombatProfile } from "../parsers/derive.js";
import { describe, it, expect, beforeEach } from "vitest";
import {
  isActive,
  withEffect,
  activeEffects,
  effectsInPlay,
} from "../core/rules/effects.js";
import { spellCastControl } from "../magic/views/cast-control.js";
import { targetLines } from "../core/views/target-line.js";
import { plainLabel } from "../utils/unit-name.js";
import { LORES } from "../data/spells.js";
import { spellFacts } from "../data/spell-effects.js";
import { combatView } from "../combat/views/combat-card.js";
import { spellDuration } from "../data/buffs.js";
import {
  saveRound,
  saveIsOpponentTurn,
  saveFirstTurn,
  savePhaseIndex,
  saveCharacterAssignments,
  saveUnitStatus,
} from "../state.js";
import { renderGameScreen } from "../screens/game.js";
import { getAllSubPhases } from "../phases.js";
import { getApp, loadArmy, startGame } from "./helpers.js";
import { bindEffectControls } from "../steps/views/effects-panels.js";
import { currentGame, saveActiveEffects } from "../state.js";

const all = getAllSubPhases();
const at = (round, opponent) => {
  saveRound(round);
  saveIsOpponentTurn(opponent);
};

beforeEach(() => localStorage.clear());

describe("a Remains in Play spell and its caster", () => {
  it("ends when they're slain, not a spell with a time of its own", () => {
    const army = startGame(loadArmy("vampire-counts"));
    const caster = defined(army.units.find((u) => u.isCaster));
    const cast = (/** @type {string} */ name, /** @type {any} */ until) =>
      partial({
        source: "spell",
        id: name,
        name,
        until,
        ownerId: caster.id,
        unitId: caster.id,
        round: 1,
        opponentTurn: false,
      });
    saveActiveEffects([cast("Stays", "dispelled"), cast("Turn", "turn")]);
    const names = () => effectsInPlay(army, currentGame()).map((e) => e.name);
    expect(names()).toEqual(["Stays", "Turn"]);
    saveUnitStatus(caster.id, "destroyed", true);
    expect(names()).toEqual(["Turn"]);
    saveUnitStatus(caster.id, "destroyed", false);
    expect(names()).toEqual(["Stays", "Turn"]);
  });
});

describe("how long an effect lasts", () => {
  /** @param {import("../state.js").ActiveEffect["until"]} until */
  const e = (until) => partial({ until, round: 2, opponentTurn: false });
  it("until the end of the turn: your turn only", () => {
    saveFirstTurn("you");
    at(2, false);
    expect(isActive(e("turn"), currentGame())).toBe(true);
    at(2, true);
    expect(isActive(e("turn"), currentGame())).toBe(false);
  });
  it("until your next Start of Turn, going first: through their turn", () => {
    saveFirstTurn("you");
    at(2, true);
    expect(isActive(e("next-start"), currentGame())).toBe(true);
    at(3, false);
    expect(isActive(e("next-start"), currentGame())).toBe(false);
  });
  it("until your next Start of Turn, going second: their next turn", () => {
    saveFirstTurn("opponent");
    at(2, true); // their turn before yours
    expect(isActive(e("next-start"), currentGame())).toBe(false);
    at(3, true); // their turn after yours
    expect(isActive(e("next-start"), currentGame())).toBe(true);
    at(3, false);
    expect(isActive(e("next-start"), currentGame())).toBe(false);
  });
  it("until the end of your next Start of Turn: that step too", () => {
    for (const first of /** @type {const} */ (["you", "opponent"])) {
      saveFirstTurn(first);
      at(first === "you" ? 2 : 3, true);
      expect(isActive(e("next-start-end"), currentGame())).toBe(true);
      at(3, false);
      savePhaseIndex(0);
      expect(isActive(e("next-start-end"), currentGame())).toBe(true);
      savePhaseIndex(1);
      expect(isActive(e("next-start-end"), currentGame())).toBe(false);
    }
  });
  it("Remains in Play: until ended", () => {
    at(5, true);
    expect(isActive(e("dispelled"), currentGame())).toBe(true);
  });
});

it("a spell's duration comes from its text", () => {
  expect(spellDuration("Until your next Start of Turn: 5+ Ward.")).toBe(
    "next-start",
  );
  expect(spellDuration('Remains in Play. 5" template…')).toBe("dispelled");
  expect(spellDuration("Friendly unit may move again.")).toBeNull();
  expect(spellDuration("Friendly unit: Reserve Move this turn.")).toBeNull();
});

it("every enchantment that lasts has a Cast control; those that don't, none", () => {
  const lasting = (/** @type {string} */ name) =>
    spellDuration(spellFacts(name).effect ?? "");
  const names = Object.values(LORES).flatMap((l) =>
    l.spells.filter((s) => s.type === "enchantment").map((s) => s.name),
  );
  expect([...new Set(names.filter((n) => !lasting(n)))].sort()).toEqual([
    "Apotheosis",
    "Raise Dead",
  ]);
  expect(lasting("Daemonic Vessel")).toBe("turn");
  expect(lasting("'Ere We Go!")).toBe("turn");
  expect(lasting("Fleshy Abundance (Nurgle)")).toBe("dispelled");
  expect(lasting("Rapid Regeneration")).toBe("next-start-end");
});

it.each([
  ["Daemonic Vessel", "effectToggle", "the caster, their mount and unit"],
  ["Light of Protection", "effectToggle", "The caster and friendly units"],
  ["Portent of Warding", "effectToggle", "The caster and friendly units"],
  ["Fleshy Abundance (Nurgle)", "effectToggle", "The caster and their unit"],
  ["Rapid Regeneration", "effectTarget", "friendly unit gains"],
  // cast from the caster, on one unit in Command range (or all)
  ["Hellish Vigour", "effectTarget", "1 friendly"],
])("%s: %s, its reminder without how long it lasts", (name, hook, text) => {
  const army = loadArmy("bretonnian-exiles");
  const wizard = defined(army.units.find((u) => u.isCaster));
  const spell = defined(
    Object.values(LORES)
      .flatMap((l) => l.spells)
      .find((s) => s.name === name),
  );
  const { data } = spellCastControl(
    army,
    wizard,
    { name, range: spell.range, effect: spellFacts(name).effect },
    "turn",
  );
  expect(data).toHaveProperty(hook);
  expect(JSON.parse(data[hook]).effect.startsWith(text)).toBe(true);
});

it("a spell on one unit or all: all of them is a choice too", () => {
  const army = loadArmy("bretonnian-exiles");
  const wizard = defined(army.units.find((u) => u.isCaster));
  const controlOf = (/** @type {string} */ name, range = "Self") =>
    spellCastControl(army, wizard, { name, range, effect: "x" }, "turn");
  expect(controlOf("Wings", '18"').options?.map((o) => o.value)).not.toContain(
    "all",
  );
  const control = controlOf("Hellish Vigour");
  getApp().innerHTML = `<select data-effect-target='${control.data.effectTarget}'><option value="all" selected></option></select>`;
  bindEffectControls(() => {});
  defined(document.querySelector("select")).dispatchEvent(new Event("change"));
  const [effect] = activeEffects(currentGame());
  // shown on the caster, whose range it is
  expect(effect).toMatchObject({ unitId: wizard.id, all: true });
  const after = controlOf("Hellish Vigour");
  expect(after.options?.filter((o) => o.selected).map((o) => o.value)).toEqual([
    "all",
  ]);
  expect(targetLines(after)[0].text).toBe("On: All in Command range (10+)");
});

it("a self-only enchantment is cast with one tap; others pick a unit", () => {
  const army = loadArmy("bretonnian-exiles");
  const wizard = defined(army.units.find((u) => u.isCaster));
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
    ).data,
  ).toHaveProperty("effectToggle");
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
    ).data,
  ).toHaveProperty("effectTarget");
});

it("Eternal Taskmaster: recorded on Command, shown on its combat card, ended with ✕", () => {
  saveCharacterAssignments({});
  const army = loadArmy("mc-skeleton-horde");
  startGame(army);
  saveFirstTurn("you");
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
  renderGameScreen(army);
  const toggle = defined(
    findAll(getApp(), "[data-effect-toggle]").find((b) =>
      defined(b.dataset.effectToggle).includes("Eternal Taskmaster"),
    ),
  );
  expect(toggle).toBeTruthy();
  toggle.click();
  expect(activeEffects(currentGame()).map((e) => e.name)).toContain(
    "Eternal Taskmaster",
  );

  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Eternal Taskmaster:");
  expect(getApp().textContent).toContain("Hatred");
  find(getApp(), "[data-effect-end]").click();
  expect(activeEffects(currentGame())).toEqual([]);
});

it("an effect is recorded once per source (no saved game needed)", () => {
  const spell = {
    source: /** @type {const} */ ("spell"),
    ownerId: "w",
    name: "Oaken Shield",
    effect: "5+ Ward",
    until: /** @type {const} */ ("next-start"),
  };
  /** @type {import("../state.js").GameState} */
  const game = partial({
    round: 1,
    isOpponentTurn: false,
    firstTurn: "you",
    activeEffects: [],
  });
  const first = withEffect({ ...spell, unitId: "a" }, game);
  const both = withEffect(
    { ...spell, unitId: "b" },
    { ...game, activeEffects: first },
  );
  expect(both.map((e) => e.unitId)).toEqual(["b"]);
});

it("Stupidity failed on Start of Turn shows on the unit's Movement row", () => {
  saveCharacterAssignments({});
  const army = loadArmy("dark-elves");
  startGame(army);
  saveFirstTurn("you");
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "start-of-turn"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Start of Turn Rolls");
  const toggle = defined(
    findAll(getApp(), "[data-effect-toggle]").find((b) =>
      defined(b.dataset.effectToggle).includes("Stupidity"),
    ),
  );
  expect(toggle.textContent).toContain("Failed?");
  toggle.click();
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "remaining-moves"));
  renderGameScreen(army);
  expect(getApp().textContent).toContain("Stupidity:");
  expect(getApp().textContent).toContain("Can't move");
});

describe("Green Knight stays asleep", () => {
  const goTo = (army, step) => {
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === step));
    renderGameScreen(army);
  };
  const setup = () => {
    saveCharacterAssignments({});
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    saveFirstTurn("you");
    saveRound(2);
    saveIsOpponentTurn(false);
    return army;
  };
  // the step lists the rule's chip while it has something to say
  const placeText = "Guardian of the Sacred Sites";

  it("shows the placement reminder until the toggle is on", () => {
    const army = setup();
    goTo(army, "start-of-turn");
    const toggle = defined(
      findAll(getApp(), "[data-effect-toggle]").find((b) =>
        defined(b.dataset.effectToggle).includes("Guardian of the Sacred"),
      ),
    );
    expect(toggle.textContent).toContain("Stays asleep?");
    goTo(army, "compulsory-moves");
    expect(getApp().textContent).toContain(placeText);

    goTo(army, "start-of-turn");
    defined(
      findAll(getApp(), "[data-effect-toggle]").find((b) =>
        defined(b.dataset.effectToggle).includes("Guardian of the Sacred"),
      ),
    ).click();
    goTo(army, "compulsory-moves");
    expect(getApp().textContent).not.toContain(placeText);
  });

  it("clears at the end of the turn", () => {
    const army = setup();
    goTo(army, "start-of-turn");
    defined(
      findAll(getApp(), "[data-effect-toggle]").find((b) =>
        defined(b.dataset.effectToggle).includes("Guardian of the Sacred"),
      ),
    ).click();
    expect(activeEffects(currentGame())).toHaveLength(1);
    saveIsOpponentTurn(true);
    expect(activeEffects(currentGame())).toEqual([]);
    saveRound(3);
    saveIsOpponentTurn(false);
    goTo(army, "compulsory-moves");
    expect(getApp().textContent).toContain(placeText);
  });
});

describe("the gaps", () => {
  it("an item used on the Command step that lasts is a Command ability", async () => {
    const { itemBuffs } = await import("../data/buffs.js");
    const unit = testUnit({
      magicItems: [
        {
          name: "Test Charm",
          effect:
            "Single use. During the Command sub-phase, make a Leadership test. If passed, until your next Start of Turn sub-phase, this character and their unit gains +D3 WS (max 10).",
        },
      ],
    });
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
      partial({
        id: "blessings of khaine-renegade",
        displayName: "Blessings of Khaine",
      }),
    ];
    addCombatProfile(army.units[0]); // re-worked out, as when the army is read
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
    renderGameScreen(army);
    const sel = defined(
      findAll(getApp(), "select[data-effect-choice]").find((el) =>
        el.textContent.includes("Bloodshield of Khaine"),
      ),
    );
    expect(sel).toBeTruthy();
  });

  it("a Wight Lord BSB's 🚩 is the Wight Banner", async () => {
    const { installInfoModal } = await import("../tools/info-sheet.js");
    installInfoModal();
    saveCharacterAssignments({});
    const army = loadArmy("bretonnia");
    const bsb = defined(army.units.find((u) => u.isBSB));
    bsb.specialRules = [
      ...(bsb.specialRules ?? []),
      partial({ id: "wight banner", displayName: "Wight Banner" }),
    ];
    addCombatProfile(bsb); // re-worked out, as when the army is read
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "choose-fight"));
    renderGameScreen(army);
    const flag = find(getApp(), '[data-info="aid:hold-your-ground"]');
    flag.click();
    expect(byId("info-sheet").textContent).toContain("Wight Banner");
    byId("info-sheet").remove();
  });

  it("in a Troll Horde, the Troll Hag's line names Oi! Dis Way!; Troll units show no 🧌 Ld", async () => {
    const { installInfoModal } = await import("../tools/info-sheet.js");
    installInfoModal();
    saveCharacterAssignments({});
    const army = loadArmy("trolls");
    startGame(army);
    savePhaseIndex(all.findIndex((s) => s.subPhase.id === "rally"));
    renderGameScreen(army);
    const links = findAll(getApp(), '[data-info="aid:troll"]');
    expect(links).toHaveLength(1);
    expect(
      links[0].closest("[data-row]")?.querySelector("[data-row-name]")
        ?.textContent,
    ).toContain("\u{1F9CC}");
    expect(links[0].textContent).not.toContain("Motherly Love");
    // no 🧌 with a number by any unit's Ld
    expect(
      findAll(getApp(), "[data-info]").some((b) =>
        /\u{1F9CC}\d/u.test(b.textContent),
      ),
    ).toBe(false);
    links[0].click();
    expect(byId("info-sheet").textContent).toMatch(/Leadership \d+/);
    byId("info-sheet").remove();
  });
});

describe("Level of Wizardry", () => {
  it("each Wizard's level, casting bonus and (with Channelling) dice", async () => {
    const { wizardryLine } = await import("../magic/views/wizardry.js");
    const { saveScenarioOptions, getScenarioOptions } =
      await import("../state.js");
    expect(wizardryLine({ wizardLevel: 3 })).toContain("Level 3");
    expect(wizardryLine({ wizardLevel: 3 })).toContain("+2 to cast");
    expect(wizardryLine({ wizardLevel: 1 })).toContain("+1 to cast");
    expect(wizardryLine({ wizardLevel: 4 }, { dispel: true })).toContain(
      "+2 to dispel",
    );
    expect(wizardryLine({ wizardLevel: 2 }, { dispel: true })).toContain(
      "18″ range",
    );
    saveScenarioOptions({ ...getScenarioOptions(), channelling: true });
    // the dice only where they're rolled (Select Spells), not in play
    expect(wizardryLine({ wizardLevel: 3 })).not.toContain("Channelling");
    expect(wizardryLine({ wizardLevel: 3 }, { channelling: true })).toContain(
      "Channelling 2D3",
    );
    expect(wizardryLine({ wizardLevel: 2 }, { channelling: true })).toContain(
      "Channelling D3+1",
    );
    expect(wizardryLine({ wizardLevel: null })).toBe("");
    // your Conjuration: cast, and dispel their Remains in Play spells
    expect(wizardryLine({ wizardLevel: 3 }, { both: true })).toContain(
      "+2 to cast and dispel \u00B7 24\u2033 dispel range",
    );
  });

  it("only models with a Level of Wizardry are marked as Wizards", async () => {
    const { roleTags } = await import("../utils/roles.js");
    const lm = loadArmy("lizardmen");
    const bastiladon = defined(lm.units.find((u) => u.name === "Bastiladon"));
    expect(bastiladon.isCaster).toBe(true);
    expect(roleTags(bastiladon)).not.toContain("Wizard");
    expect(
      roleTags(defined(lm.units.find((u) => u.name === "Skink Priest"))),
    ).toContain("Wizard");
  });

  it("items that add to the Dispel range: always, or near a woodland", async () => {
    const { dispelRangeOf } = await import("../magic/views/wizardry.js");
    expect(
      dispelRangeOf({
        wizardLevel: 2,
        magicItems: [
          {
            name: "Prayer Icon of Quenelles",
            effect:
              '+3" to Dispel range. +1 to Dispel rolls when attempting to dispel Hex spells.',
          },
        ],
      }),
    ).toEqual({ range: 21, note: "" });
    expect(
      dispelRangeOf({
        wizardLevel: 3,
        magicItems: [
          {
            name: "Oaken Stave",
            effect:
              'When within 3" of a woodland, Dispel range increases by 3" and when making a Dispel roll, roll an extra D6 and discard the lowest.',
          },
        ],
      }),
    ).toEqual({ range: 24, note: "27\u2033 near a woodland" });
  });

  it("reads the level from a list's options or its rules", () => {
    const de = loadArmy("dark-elves");
    expect(
      defined(de.units.find((u) => u.name === "Supreme Sorceress")).wizardLevel,
    ).toBe(3);
    const lm = loadArmy("lizardmen");
    expect(
      defined(lm.units.find((u) => u.name === "Slann Mage-Priest")).wizardLevel,
    ).toBe(4);
  });
});

it("Goad Beast only goes on monstrous creatures and behemoths (or a model riding one)", () => {
  saveCharacterAssignments({});
  const army = loadArmy("de-renegade-draft");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
  renderGameScreen(army);
  const sel = /** @type {HTMLSelectElement} */ (
    defined(
      findAll(getApp(), "select[data-effect-target]").find((el) =>
        defined(el.dataset.effectTarget).includes("Goad Beast"),
      ),
    )
  );
  expect(sel).toBeTruthy();
  const offered = new Set([...sel.options].map((o) => o.value).filter(Boolean));
  const monster = (u) =>
    ["MCr", "Be"].some(
      (t) => u.stats?.[0]?.troopType?.includes(t) || u.mount?.troopType === t,
    );
  const expected = army.units.filter(monster).map((u) => u.id);
  expect(expected.length).toBeGreaterThan(0);
  expect([...offered].sort()).toEqual(expected.sort());
  // a chariot, howdah or monstrous cavalry isn't a monster
  const notMonsters = army.units.filter((u) =>
    /Ch$|MCa/.test(u.mount?.troopType ?? ""),
  );
  for (const u of notMonsters) expect(offered.has(u.id), u.name).toBe(false);
});

// only the draft gives it: neither the legacy War Hydra nor v1.5's has it
it("a War Hydra has its regrowing-heads rule once in the draft, none in v1.5", async () => {
  const { saveSupplementVersion } = await import("../state.js");
  const fs = await import("node:fs");
  const catalog = (await import("../data/battle-builder-catalog.json")).default;
  const { bbToList } = await import("../parsers/from-battle-builder.js");
  const { parseArmyList } = await import("../army.js");
  const { stepInfo } = await import("../core/rules/step-chips.js");
  for (const [v, count] of /** @type {const} */ ([
    ["v1.5", 0],
    ["v1.5.2.2", 1],
  ])) {
    localStorage.clear();
    saveSupplementVersion("de-renegade", v);
    const army = parseArmyList(
      bbToList(
        JSON.parse(
          fs.readFileSync(
            "src/test/fixtures/dark-elves-monster-mash.bb.json",
            "utf8",
          ),
        ),
        catalog,
      ),
    );
    const hydra = defined(army.units.find((u) => /hydra/i.test(u.name)));
    const chips = (
      stepInfo(army, "command", "strategy", currentGame()).get(hydra.id) ?? []
    )
      .map((c) => c.name)
      .filter((n) => /one head is severed/i.test(n));
    expect(chips, `version ${v}`).toHaveLength(count);
  }
});

it("a War Hydra's Wounds can be set higher on the Command step only", async () => {
  const fs = await import("node:fs");
  const catalog = (await import("../data/battle-builder-catalog.json")).default;
  const { bbToList } = await import("../parsers/from-battle-builder.js");
  const { parseArmyList } = await import("../army.js");
  const { getCasualties, saveCasualties, saveSupplementVersion } =
    await import("../state.js");
  // the list's version: the draft's War Hydra regrows its heads
  localStorage.clear();
  saveSupplementVersion("de-renegade", "v1.5.2.2");
  const army = parseArmyList(
    bbToList(
      JSON.parse(
        fs.readFileSync(
          "src/test/fixtures/dark-elves-monster-mash.bb.json",
          "utf8",
        ),
      ),
      catalog,
    ),
  );
  startGame(army);
  const hydra = defined(army.units.find((u) => /hydra/i.test(u.name)));
  saveCasualties(hydra.id, 2);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
  renderGameScreen(army);
  // no Wounds-lost steppers on Command; a pip per lost Wound, to regrow
  expect(
    getApp().querySelector(`[data-casualty-unit="${hydra.id}"]`),
  ).toBeNull();
  const pips = /** @type {NodeListOf<HTMLButtonElement>} */ (
    getApp().querySelectorAll(`button[data-regrow-unit="${hydra.id}"]`)
  );
  expect([...pips].map((b) => b.dataset.wounds)).toEqual(["4", "5"]);
  expect(getApp().textContent).toContain("3/5");
  pips[0].click();
  expect(getCasualties()[hydra.id]).toBe(1);
  // not on other steps
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "shoot"));
  renderGameScreen(army);
  expect(getApp().querySelector("[data-regrow-unit]")).toBeNull();
});

it("an effect is back when you step back into its turn", () => {
  const army = loadArmy("dark-elves");
  startGame(army);
  saveRound(2);
  saveActiveEffects(
    withEffect(
      {
        source: "ability",
        ownerId: "x",
        unitId: "y",
        name: "Hold Fast",
        effect: "+1 Ld",
        until: "turn",
      },
      currentGame(),
    ),
  );
  saveIsOpponentTurn(true);
  renderGameScreen(army);
  expect(activeEffects(currentGame())).toEqual([]); // ended
  // the opponent's turn records something of its own
  saveActiveEffects(
    withEffect(
      {
        source: "spell",
        ownerId: "w",
        unitId: "y",
        name: "Oaken Shield",
        effect: "5+ Ward",
        until: "next-start",
      },
      currentGame(),
    ),
  );
  saveIsOpponentTurn(false); // Previous: back to your turn
  renderGameScreen(army);
  expect(activeEffects(currentGame()).map((e) => e.name)).toContain(
    "Hold Fast",
  );
});

it("an effect isn't shown on a turn before the one it was recorded in", () => {
  /** @type {import("../state.js").GameState} */
  const opponentsTurn = partial({
    round: 2,
    isOpponentTurn: true,
    firstTurn: "you",
    activeEffects: [],
  });
  const [ward] = withEffect(
    {
      source: "spell",
      ownerId: "w",
      unitId: "y",
      name: "Oaken Shield",
      effect: "5+ Ward",
      until: "next-start",
    },
    opponentsTurn,
  );
  expect(isActive(defined(ward), opponentsTurn)).toBe(true);
  // Previous: back to your turn of the same round, before it was cast
  expect(
    isActive(defined(ward), { ...opponentsTurn, isOpponentTurn: false }),
  ).toBe(false);
});

/** The list on the page for a spell or an ability, by its name */
const listFor = (/** @type {string} */ name) =>
  /** @type {HTMLSelectElement} */ (
    defined(
      findAll(getApp(), "select[data-effect-target]").find((el) =>
        defined(el.dataset.effectTarget).includes(name),
      ),
    )
  );

/** Choose one in a list, as a tap would; the button around it afterwards
 * @param {string} name @param {number} index */
function choose(name, index) {
  const list = listFor(name);
  const label = list.options[index].textContent;
  list.selectedIndex = index;
  list.dispatchEvent(new Event("change"));
  return { button: defined(listFor(name).parentElement).textContent, label };
}

it("a spell cast on a unit: the button says Cast ✓, the unit named under it", () => {
  saveCharacterAssignments({});
  const army = loadArmy("bretonnian-exiles");
  const wizard = defined(army.units.find((u) => u.name === "Outcast Wizard"));
  startGame(army);
  const cast = (/** @type {string | undefined} */ unitId) => {
    if (unitId)
      saveActiveEffects(
        withEffect(
          {
            source: "spell",
            ownerId: wizard.id,
            unitId,
            name: "Test",
            effect: "Fly",
            until: "dispelled",
          },
          currentGame(),
        ),
      );
    return spellCastControl(
      army,
      wizard,
      { name: "Test", range: '12"' },
      "turn",
    );
  };
  expect(targetLines(cast(undefined))).toEqual([]);
  const on = cast(army.units[1].id);
  expect([on.face, on.pressed]).toEqual(["Cast ✓", true]);
  expect(targetLines(on)).toEqual([
    { text: `On: ${plainLabel(army.units[1])}`, tint: "magic" },
  ]);
});

it("an ability on another unit: the button says so, the unit named under it", () => {
  saveCharacterAssignments({});
  const army = loadArmy("de-renegade-draft");
  startGame(army);
  savePhaseIndex(all.findIndex((s) => s.subPhase.id === "command"));
  renderGameScreen(army);
  expect(defined(listFor("Goad Beast").parentElement).textContent).toContain(
    "Passed?",
  );
  const { button, label } = choose("Goad Beast", 1);
  expect(button).toContain("Passed ✓");
  expect(getApp().textContent).toContain(`On: ${label}`);
  choose("Goad Beast", 0);
  expect(getApp().textContent).not.toContain(`On: ${label}`);
});

describe("an effect on a caster and their unit", () => {
  /** @param {string} name */
  const castInUnit = (name) => {
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    saveFirstTurn("you");
    const wizard = defined(army.units.find((u) => u.isCaster));
    const host = defined(
      army.units.find((u) => u.category === "core" && u.strength > 1),
    );
    saveCharacterAssignments({ [wizard.id]: host.id });
    const spell = defined(
      Object.values(LORES)
        .flatMap((l) => l.spells)
        .find((s) => s.name === name),
    );
    const { data } = spellCastControl(
      army,
      wizard,
      { name, range: spell.range, effect: spellFacts(name).effect },
      "turn",
    );
    saveActiveEffects(withEffect(JSON.parse(data.effectToggle), currentGame()));
    const row = defined(combatView(army)).rows.find(
      (r) => r.unitId === host.id,
    );
    const namesOf = (/** @type {any} */ r) =>
      r.bands
        .filter((/** @type {any} */ b) => b.kind === "effects")
        .flatMap((/** @type {any} */ b) =>
          b.effects.map((/** @type {any} */ e) => e.name),
        );
    return {
      unit: namesOf(row),
      caster: namesOf(
        defined(
          row?.joined.find((/** @type {any} */ c) => c.unitId === wizard.id),
        ),
      ),
    };
  };

  it("shows on the unit's card, not under the caster", () => {
    expect(castInUnit("Daemonic Vessel")).toEqual({
      unit: ["Daemonic Vessel"],
      caster: [],
    });
  });

  it("stays under the caster when it's theirs alone", () => {
    expect(castInUnit("Mantle of Ghorok")).toEqual({
      unit: [],
      caster: ["Mantle of Ghorok"],
    });
  });

  it("every spell that names the caster's unit is one", () => {
    const named = Object.values(LORES)
      .flatMap((l) => l.spells)
      .filter((s) =>
        /caster(, their mount)? and (their )?(friendly )?units?\b/i.test(
          spellFacts(s.name).effect ?? "",
        ),
      )
      .map((s) => s.name);
    expect(named).toContain("Daemonic Vessel");
    expect(named.filter((n) => !spellFacts(n).wholeUnit)).toEqual([]);
  });

  it("a bonus chosen from a list keeps it", () => {
    const choices = [
      ["A", "for the unit", { wholeUnit: true }],
      ["B", "for its owner"],
    ];
    /** @param {object} base @param {number} i */
    const choose = (base, i) => {
      const data = { source: "ability", ownerId: "a", unitId: "a", name: "X" };
      getApp().innerHTML = `<select data-effect-choice='${JSON.stringify({ ...data, until: "turn", choices, ...base })}'><option value="${i}" selected></option></select>`;
      bindEffectControls(() => {});
      defined(document.querySelector("select")).dispatchEvent(
        new Event("change"),
      );
      return Boolean(activeEffects(currentGame()).at(-1)?.wholeUnit);
    };
    expect(choose({}, 0)).toBe(true);
    expect(choose({}, 1)).toBe(false);
    // the whole ability is (My Will Be Done)
    expect(choose({ wholeUnit: true }, 1)).toBe(true);
  });
});
