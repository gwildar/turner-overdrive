import { defined, findAll, partial, testArmy } from "../typed.js";
import { byId, find } from "../../dom.js";
import { addCombatProfile } from "../../parsers/army-from-list.js";
import { saveUnitStatus } from "../../state.js";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderGameScreen } from "../../screens/game.js";
import * as Nav from "../../navigate.js";
import { getKnownSpells } from "../../magic/rules/caster.js";
import { loadArmy, startGame, getApp, withCombatProfiles } from "../helpers.js";
import {
  savePhaseIndex,
  getPhaseIndex,
  saveCharacterAssignments,
  saveTimings,
  saveDeploymentTime,
  saveScenarioOptions,
} from "../../state.js";
import { getAllSubPhases, subPhaseToIndex } from "../../phases.js";
import { currentGame } from "../../state.js";

describe("Game Screen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
  });

  afterEach(() => vi.restoreAllMocks());

  it("shows round counter", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Round 1");
  });

  it("shows army name", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain(army.name);
  });

  it("shows first sub-phase heading", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Start of Turn");
  });

  it("shows phase name", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Strategy Phase");
  });

  it("shows step counter", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Step 1 of");
  });

  it("shows Previous and Next buttons", () => {
    renderGameScreen(army);
    expect(getApp().querySelector("#prev-btn")).toBeTruthy();
    expect(getApp().querySelector("#next-btn")).toBeTruthy();
  });

  it("disables Previous on first step", () => {
    renderGameScreen(army);
    expect(find(getApp(), "#prev-btn").hasAttribute("disabled")).toBe(true);
  });

  it("shows New Game button", () => {
    renderGameScreen(army);
    expect(getApp().querySelector("#new-game-btn")).toBeTruthy();
  });

  it("New Game button navigates to setup", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    renderGameScreen(army);
    const origConfirm = window.confirm;
    window.confirm = () => true;
    byId("new-game-btn").click();
    window.confirm = origConfirm;
    expect(Nav.navigate).toHaveBeenCalledWith("/");
  });

  it("has no Home button: New Game is the way out", () => {
    renderGameScreen(army);
    expect(getApp().querySelector("#manage-army-btn")).toBeNull();
    expect(getApp().querySelector("header")?.textContent).not.toContain("Home");
    expect(byId("new-game-btn")).toBeTruthy();
  });

  it("the round sits on the left of the header", () => {
    renderGameScreen(army);
    const header = find(getApp(), "header");
    const left = defined(header.querySelector("div > div"));
    expect(left.textContent).toMatch(/^\s*Round 1/);
  });

  describe("phase bar", () => {
    it("each other phase is a button, bar and name together; the current one isn't", () => {
      savePhaseIndex(subPhaseToIndex("combat", "choose-fight"));
      renderGameScreen(army);
      const header = find(getApp(), "header");
      const buttons = findAll(header, "button[data-phase]");
      expect(buttons.map((b) => b.textContent?.trim())).toEqual([
        "Strategy",
        "Movement",
        "Shooting",
        "Scoring",
      ]);
      const current = find(header, '[aria-current="step"]');
      expect(current.textContent?.trim()).toBe("Combat");
      expect(current.tagName).not.toBe("BUTTON");
    });

    it("tapping a phase goes to its first step", () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      savePhaseIndex(subPhaseToIndex("combat", "choose-fight"));
      renderGameScreen(army);
      find(getApp(), 'button[data-phase="1"]').click();
      expect(Nav.navigate).toHaveBeenCalledWith(
        "/game/1/movement/declare-charges",
      );
    });

    it("tapping a phase skips its steps that don't apply", () => {
      vi.spyOn(Nav, "navigate").mockImplementation(() => {});
      const emptyArmy = testArmy({ name: "Empty", units: [], skipPhases: [] });
      startGame(emptyArmy);
      savePhaseIndex(subPhaseToIndex("movement", "declare-charges"));
      renderGameScreen(emptyArmy);
      find(getApp(), 'button[data-phase="0"]').click();
      expect(Nav.navigate).toHaveBeenCalledWith("/game/1/strategy/conjuration");
    });
  });

  it("has no Old World Builder link", () => {
    renderGameScreen(army);
    expect(
      getApp().querySelector('a[href*="old-world-builder.com"]'),
    ).toBeNull();
  });

  describe("shooting phase", () => {
    it("shows shooting units for armies with ranged weapons", () => {
      // Navigate to Choose Target sub-phase (shooting)
      savePhaseIndex(7); // shoot
      renderGameScreen(army);
      expect(getApp().textContent).toContain("Shooting");
    });

    it("shows Repeater Crossbow without also matching Crossbow", () => {
      savePhaseIndex(7);
      renderGameScreen(army);
      const panel = find(getApp(), '[data-panel="shooting"]');
      expect(panel.textContent).toContain("Repeater Crossbow");
      // Weapon name spans must not include a standalone "Crossbow" entry —
      // "repeater crossbows" in equipment must not also match the "crossbow" key.
      const weaponNameSpans = [
        ...panel.querySelectorAll(".text-wh-muted.text-sm"),
      ];
      const weaponNames = weaponNameSpans.map((el) => el.textContent.trim());
      expect(weaponNames).not.toContain("Crossbow");
    });
  });

  describe("combat phase", () => {
    it("shows combat phase heading", () => {
      savePhaseIndex(9); // choose-fight
      renderGameScreen(army);
      expect(getApp().textContent).toContain("Combat");
    });

    it("shows unit points on combat card", () => {
      savePhaseIndex(9); // choose-fight
      renderGameScreen(army);
      expect(getApp().textContent).toMatch(/\d+pts/);
    });

    it("shows Close Order as a chip on the unit's combat card (no Special Rules panel)", () => {
      savePhaseIndex(9); // choose-fight (includes combat result)
      renderGameScreen(army);
      const chip = findAll(getApp(), "[data-info]").find((b) =>
        /Close Order/.test(b.textContent),
      );
      expect(chip).toBeTruthy();
      expect(getApp().textContent).not.toContain("Special Rules This Step");
    });
  });

  describe("last step", () => {
    it("shows End Turn on last step", () => {
      savePhaseIndex(10); // last step (Scoring)
      renderGameScreen(army);
      expect(find(getApp(), "#next-btn").textContent).toContain("End Turn");
    });
  });
});

describe("Game Screen with Lizardmen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("lizardmen");
    startGame(army);
  });

  it("renders without errors", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Round 1");
    expect(getApp().textContent).toContain(army.name);
  });
});

describe("Shooting phase with Lizardmen", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("lizardmen");
    startGame(army);
    savePhaseIndex(7); // shoot
  });

  it("shows Solar Engine in spells", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Solar Engine");
  });

  it("shows Engine of the Gods in spells", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Engine of the Gods");
  });

  it("shows Javelin alongside Engine for same unit", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Javelin");
  });
});

describe("Game Screen with Bretonnia", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnia");
    startGame(army);
  });

  it("renders without errors", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Round 1");
    expect(getApp().textContent).toContain(army.name);
  });
});

describe("Shooting phase with Bretonnia charge army", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnia-charge");
    startGame(army);
    savePhaseIndex(7); // shoot
  });

  it("shows merged squires with BS from rules-index", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Squire");
    expect(text).toContain("BS3");
    expect(text).toContain("Longbow");
  });

  it("does not show unit count for merged units", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    // 3 squire units merged — should not show x10 or x30
    expect(text).not.toMatch(/Squire\s*x\d/);
  });
});

describe("Combat phase with Bretonnia charge army", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnia-charge");
    startGame(army);
    savePhaseIndex(9); // choose-fight
  });

  it("shows combat units with stats ordered by initiative", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Combat Units");
    expect(text).toContain("I5");
    expect(text).toContain("T:4");
  });

  it("shows ridden monster with combined wounds and mount name", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    // Baron on Hippogryph: W3 + (+3) = W6, T4 + (+1) = T5
    expect(text).toContain("(Hippogryph)");
    expect(text).toContain("W:6");
    expect(text).toContain("T:5");
  });

  it("shows attacks next to weapon line", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("A4");
    expect(text).toContain("Lance");
  });

  it("calculates armour save for Baron with heavy armour + shield + barding", () => {
    renderGameScreen(army);
    // Baron: heavy armour (5+) + shield (-1) + barding (-1) = 3+
    const text = getApp().textContent;
    expect(text).toContain("AS:3+");
  });

  it("gives each Knights Errant unit its own card (they track casualties)", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toMatch(/Knights Errant\s*x\d/);
  });

  it("shows lance weapon under combat units", () => {
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Lance");
  });

  it("shows The Grail Vow and Magical on ridden monster character card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const baronCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Baron Guy de Bastille"),
      ),
    );
    expect(baronCard).toBeTruthy();
    expect(baronCard.textContent).toContain("The Grail Vow");
    expect(baronCard.textContent).toContain("Magical");
  });

  it("shows The Grail Vow from special rules in footer", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const dukeCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Duke Gerard"),
      ),
    );
    expect(dukeCard).toBeTruthy();
    expect(dukeCard.textContent).toContain("The Grail Vow");
  });
});

describe("Combat phase with Dark Elves", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
    savePhaseIndex(9); // choose-fight
  });

  it("shows champion magic weapon replacing mundane weapon", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Cold One Knight"),
      ),
    );
    expect(knightsCard).toBeTruthy();
    expect(knightsCard.textContent).toContain("Spelleater Axe");
    expect(knightsCard.textContent).toContain("Dread Knight");
  });

  it("shows MR from champion magic items on unit card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Cold One Knight"),
      ),
    );
    expect(knightsCard).toBeTruthy();
    expect(knightsCard.textContent).toContain("MR:-2");
  });

  it("only shows Magical on champion weapon line, not rank-and-file", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Cold One Knight"),
      ),
    );
    expect(knightsCard).toBeTruthy();
    const weaponLines = findAll(knightsCard, "[data-weapon]");
    const champLine = defined(
      weaponLines.find((el) => el.textContent.includes("Spelleater Axe")),
    );
    const lanceLine = defined(
      weaponLines.find((el) => el.textContent.includes("Lance")),
    );
    expect(champLine.textContent).toContain("Magical");
    expect(lanceLine.textContent).not.toContain("Magical");
  });

  it("stacks Armoured Hide with armour for Cold One Knights", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Cold One Knight"),
      ),
    );
    expect(knightsCard).toBeTruthy();
    // Full plate (4+) + Armoured Hide 1 (-1) + shield (-1) = 2+
    expect(knightsCard.textContent).toContain("AS:2+");
  });

  it("includes magic shield in armour save calculation", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const dreadlordCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Dark Elf Dreadlord"),
      ),
    );
    expect(dreadlordCard).toBeTruthy();
    // Full plate (4+) + Shield of Ghrond (-1) = 3+
    expect(dreadlordCard.textContent).toContain("AS:3+");
  });

  it("does not show Magical Attacks for shooting-only weapons like Sword of Sorrow", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const masterCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Dark Elf Master"),
      ),
    );
    expect(masterCard).toBeTruthy();
    expect(masterCard.textContent).not.toContain("Magical");
  });

  it("shows mount armour save (AS:4+) for Supreme Sorceress on Black Dragon", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const sorceressCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Supreme Sorceress"),
      ),
    );
    expect(sorceressCard).toBeTruthy();
    // Sorceress has no armour — should inherit Black Dragon's natural AS:4+
    expect(sorceressCard.textContent).toContain("AS:4+");
  });
});

describe("Combat phase with Bretonnian Exiles", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(9); // choose-fight
  });

  it("shows Frontier Axe on Baron combat card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const baronCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Baron"),
      ),
    );
    expect(baronCard).toBeTruthy();
    expect(baronCard.textContent).toContain("Frontier Axe");
  });

  it("shows +D3 attacks from Virtue of Knightly Temper on Baron combat card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const baronCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Baron"),
      ),
    );
    expect(baronCard).toBeTruthy();
    expect(baronCard.textContent).toContain("+D3");
  });

  it("shows both Dolorous Blade profiles on Green Knight combat card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Green Knight"),
      ),
    );
    expect(knightCard).toBeTruthy();
    expect(knightCard.textContent).toContain("Rapid Strikes");
    expect(knightCard.textContent).toContain("Deadly Blows");
  });

  it("shows MR on Outcast Wizard combat card", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const wizardCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Outcast Wizard"),
      ),
    );
    expect(wizardCard).toBeTruthy();
    expect(wizardCard.textContent).toContain("MR:");
  });
});

describe("Armour saves with barding from mount (Aliénor de Parravon)", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("alienor-de-parravon");
    startGame(army);
    savePhaseIndex(9); // choose-fight
  });

  it("Baron on Barded Pegasus gets AS:3+ (heavy armour + shield + barding from mount)", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const baronCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Baron"),
      ),
    );
    expect(baronCard).toBeTruthy();
    expect(baronCard.textContent).toContain("AS:3+");
  });

  it("Paladin on Barded Pegasus gets AS:3+ (heavy armour + shield + barding from mount)", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const paladinCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Paladin"),
      ),
    );
    expect(paladinCard).toBeTruthy();
    expect(paladinCard.textContent).toContain("AS:3+");
  });

  it("Pegasus Knights get AS:3+ (heavy armour + barding in armour string + shield)", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Pegasus Knight"),
      ),
    );
    expect(knightsCard).toBeTruthy();
    expect(knightsCard.textContent).toContain("AS:3+");
  });

  it("Baron on Barded Pegasus shows W:4 (W3 + wBonus 1)", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const baronCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Baron"),
      ),
    );
    expect(baronCard).toBeTruthy();
    expect(baronCard.textContent).toContain("W:4");
  });

  it("Paladin on Barded Pegasus shows W:3 (W2 + wBonus 1)", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const paladinCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Paladin"),
      ),
    );
    expect(paladinCard).toBeTruthy();
    expect(paladinCard.textContent).toContain("W:3");
  });
});

describe("Vampire Counts army", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("vampire-counts");
    startGame(army);
  });

  it("shows Blood Knights with embedded Nightmare mount attacks", () => {
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Nightmare");
    expect(text).toContain("Blood Knight");
  });

  it("shows Wailing Dirge in shooting phase", () => {
    savePhaseIndex(7); // shoot
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Wailing Dirge");
    expect(text).toContain('8"');
  });
});

describe("Ogre Kingdoms army", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("ogre-kingdoms");
    startGame(army);
  });

  it("renders without errors", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Round 1");
    expect(getApp().textContent).toContain(army.name);
  });

  it("shows Ironguts with AS:5+ from innate heavy armour", () => {
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const irongutCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Irongut"),
      ),
    );
    expect(irongutCard).toBeTruthy();
    expect(irongutCard.textContent).toContain("AS:5+");
  });

  it("shows Thundertusk Riders with AS:5+ from frozen pelt", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const ttCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Thundertusk"),
      ),
    );
    expect(ttCard).toBeTruthy();
    expect(ttCard.textContent).toContain("AS:5+");
  });

  it("shows Cackling Blade extra attacks on Tyrant card", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const tyrantCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Tyrant"),
      ),
    );
    expect(tyrantCard).toBeTruthy();
    expect(tyrantCard.textContent).toContain("A5+D6");
    expect(tyrantCard.textContent).toContain("Cackling Blade");
  });

  it("shows Cannibal Totem in combat phase magic items", () => {
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).toContain("Cannibal Totem");
    expect(text).toContain("Regeneration");
  });

  it("shows Regen on Ironguts from Cannibal Totem", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const irongutCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Irongut"),
      ),
    );
    expect(irongutCard).toBeTruthy();
    expect(irongutCard.textContent).toContain("Regen:5+");
  });

  it("shows Ironblaster Rhinox with Monstrous Tusks exactly once", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const ironblasterCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Ironblaster"),
      ),
    );
    expect(ironblasterCard).toBeTruthy();
    const matches = ironblasterCard.textContent.match(/Monstrous Tusks/g);
    expect(matches).toHaveLength(1);
  });

  it("shows Thundertusk Great Tusks exactly once", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const ttCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Thundertusk"),
      ),
    );
    expect(ttCard).toBeTruthy();
    const matches = ttCard.textContent.match(/Great Tusks/g);
    expect(matches).toHaveLength(1);
  });

  it("shows Stonehorn Horns of Stone exactly once", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const shCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Stonehorn"),
      ),
    );
    expect(shCard).toBeTruthy();
    const matches = shCard.textContent.match(/Horns of Stone/g);
    expect(matches).toHaveLength(1);
  });

  it("shows Ironblaster Leadbelcher crew with Hand Weapon", () => {
    savePhaseIndex(9);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const ironblasterCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Ironblaster"),
      ),
    );
    expect(ironblasterCard).toBeTruthy();
    expect(ironblasterCard.textContent).toContain("Hand Weapon");
    expect(ironblasterCard.textContent).toContain("Leadbelcher");
  });

  it("shows crew Ld for Ironblaster on its combat card", () => {
    savePhaseIndex(9); // choose-fight (includes break test)
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const ironblasterCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes("Ironblaster"),
      ),
    );
    expect(ironblasterCard).toBeTruthy();
    expect(find(ironblasterCard, '[title="Leadership"]').textContent).toMatch(
      /Ld\s*7$/,
    );
  });
});

describe("Scoring UI", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
  });

  it("shows scoring section with Turn Times title when no objectives", () => {
    savePhaseIndex(10); // Scoring
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Turn Times");
  });

  it("shows Strategic Objectives title and score inputs when objectives enabled", () => {
    saveScenarioOptions({
      domination: true,
      baggageTrains: false,
      strategicLocations: { enabled: false, count: 3 },
      specialFeatures: false,
    });
    savePhaseIndex(10); // Scoring
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Strategic Objectives");
    expect(getApp().querySelector("#score-you")).toBeTruthy();
    expect(getApp().querySelector("#score-opponent")).toBeTruthy();
  });

  it("shows total scores when objectives enabled", () => {
    saveScenarioOptions({
      domination: true,
      baggageTrains: false,
      strategicLocations: { enabled: false, count: 3 },
      specialFeatures: false,
    });
    savePhaseIndex(10); // Scoring
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Total");
  });

  it("hides magic items in scoring sub-phase", () => {
    savePhaseIndex(10); // Scoring
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Turn Times");
    // Should NOT contain any magic items (e.g. Spelleater Axe)
    expect(getApp().textContent).not.toContain("Spelleater Axe");
  });

  it("shows Time column header in scoring table", () => {
    savePhaseIndex(10);
    renderGameScreen(army);
    const header = find(getApp(), "thead");
    expect(header.textContent).toContain("Time");
  });

  it("shows deployment row when deploymentTime is set", () => {
    saveDeploymentTime(1200000); // 20 minutes
    savePhaseIndex(10);
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Deploy");
    expect(getApp().textContent).toContain("20:00");
  });

  it("does not show deployment row when deploymentTime is null", () => {
    savePhaseIndex(10);
    renderGameScreen(army);
    expect(getApp().textContent).not.toContain("Deploy");
  });

  it("shows turn time in table when timings are set", () => {
    saveTimings({ 1: { you: { 0: 900000 }, opponent: {} } }); // 15 minutes total
    savePhaseIndex(10);
    renderGameScreen(army);
    expect(getApp().textContent).toContain("15:00");
  });

  it("does not show the Turn Timings details section", () => {
    saveTimings({ 1: { you: { 0: 900000 }, opponent: {} } });
    savePhaseIndex(10);
    renderGameScreen(army);
    expect(getApp().textContent).not.toContain("Turn Timings");
  });
});

describe("Movement phase", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("dark-elves");
    startGame(army);
  });

  it("shows movement stats table with march values on remaining-moves", () => {
    savePhaseIndex(6); // remaining-moves
    renderGameScreen(army);
    const panel = find(getApp(), '[data-panel="movement"]');
    expect(panel).toBeTruthy();
    expect(panel.textContent).toContain("Movement");
    expect(panel.textContent).toContain("March");
  });

  it("does not show random movers panel when army has no random movers", () => {
    savePhaseIndex(5); // compulsory-moves
    renderGameScreen(army);
    expect(getApp().textContent).not.toContain("Random Movers");
  });
});

describe("Shooting phase with Bretonnian Exiles (war machines)", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(7); // shoot
  });

  it("shows Bombard in shooting units", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Bombard");
  });

  it("shows Grapeshot alt profile alongside Bombard", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Grapeshot");
  });

  it("shows Bombard misfire table", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Bombard Misfire Table");
  });
});

describe("Shooting phase with exiles-correct (war machines without weapon in equipment)", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("exiles-correct");
    startGame(army);
    savePhaseIndex(7); // shoot
  });

  it("shows Bombard in shooting units", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Bombard");
  });

  it("shows Grapeshot alt profile alongside Bombard", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Grapeshot");
  });

  it("shows Bombard misfire table", () => {
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Bombard Misfire Table");
  });
});

describe("Movement phase with Bretonnia charge army", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("bretonnia-charge");
    startGame(army);
    savePhaseIndex(4); // declare-charges
    renderGameScreen(army);
  });

  it("shows fly charge distance for Baron on Hippogryph", () => {
    // Hippogryph: f=9, swiftstride (+3) → fly charge = 9 + 6 + 3 = 18"
    expect(getApp().textContent).toContain("Fly");
    expect(getApp().textContent).toContain('18"');
  });
});

describe("Banner of Har Ganeth AP modifier", () => {
  it("banner apMod field exists on Banner of Har Ganeth", async () => {
    const { MAGIC_ITEMS } = await import("../../data/magic-items.js");
    const banner = defined(
      MAGIC_ITEMS.find((i) => i.name === "Banner of Har Ganeth"),
    );
    expect(banner).toBeTruthy();
    expect(banner.apMod).toBe(-1);
  });
});

describe("Combat screen with assigned characters", () => {
  function buildMinimalArmy() {
    return withCombatProfiles(
      testArmy({
        name: "Test",
        armySlug: "test",
        faction: "Test",
        points: 100,
        composition: null,
        units: [
          {
            id: "char.001",
            name: "Lord Alaric",
            category: "characters",
            strength: 1,
            points: 200,
            stats: [
              {
                M: "4",
                WS: "6",
                BS: "3",
                S: "4",
                T: "3",
                W: "3",
                I: "5",
                A: "3",
                Ld: "9",
                Name: "Lord Alaric",
              },
            ],
            weapons: [
              {
                name: "Hand Weapon",
                s: "S",
                ap: "—",
                rules: [],
                magical: false,
                attacks: null,
                reservedAttacks: null,
              },
            ],
            shootingWeapons: [],
            magicItems: [
              {
                name: "Banner of Har Ganeth",
                type: "banner",
                points: 25,
                effect: "",
                phases: ["combat"],
                apMod: -1,
              },
            ],
            specialRules: [],
            mount: null,
            armourSave: null,
            ward: null,
            regen: null,
            magicResistance: "-1",
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
          {
            id: "knights.002",
            name: "Knights Errant",
            category: "core",
            strength: 5,
            points: 150,
            stats: [
              {
                M: "8",
                WS: "3",
                BS: "3",
                S: "3",
                T: "3",
                W: "1",
                I: "3",
                A: "1",
                Ld: "7",
                Name: "Knight Errant",
              },
            ],
            weapons: [
              {
                name: "Lance",
                s: "S+2",
                ap: "-2",
                rules: ["Armour Bane (1). Charge turn only."],
                magical: false,
                attacks: null,
                reservedAttacks: null,
              },
            ],
            shootingWeapons: [],
            magicItems: [],
            specialRules: [],
            mount: null,
            armourSave: "2+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
        ],
      }),
    );
  }

  beforeEach(() => {
    const army = buildMinimalArmy();
    saveCharacterAssignments({ "char.001": "knights.002" });
    startGame(army);
    savePhaseIndex(9); // choose-fight (combat phase)
  });

  it("assigned character does not appear as a standalone combat card", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildMinimalArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    // a unit's card, not a joined character's inside it
    const cards = findAll(combatPanel, "[data-card]").filter(
      (c) => !c.parentElement?.closest("[data-card]"),
    );
    const charCards = cards.filter(
      (c) =>
        c.textContent.includes("Lord Alaric") &&
        !c.textContent.includes("Knights Errant"),
    );
    expect(charCards.length).toBe(0);
  });

  it("host unit card contains the assigned character's name", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildMinimalArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Knights Errant"),
      ),
    );
    expect(knightsCard.textContent).toContain("Lord Alaric");
  });

  it("shows character MR inside the host unit card", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildMinimalArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Knights Errant"),
      ),
    );
    expect(knightsCard.textContent).toContain("MR:-1");
  });

  it("shows modified AP on Lance when Banner of Har Ganeth is in unit", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildMinimalArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Knights Errant"),
      ),
    );
    // Lance base AP is -2; with banner apMod -1 → should display AP-3
    expect(knightsCard.textContent).toContain("AP-3");
    expect(knightsCard.textContent).not.toContain("AP-2");
  });
});

describe("Errantry Banner conditional strength display", () => {
  function buildErrantryArmy() {
    return withCombatProfiles(
      testArmy({
        name: "Test",
        armySlug: "test",
        faction: "Test",
        points: 100,
        composition: null,
        units: [
          {
            id: "knights.003",
            name: "Knights Errant",
            category: "core",
            strength: 5,
            points: 180,
            stats: [
              {
                M: "8",
                WS: "3",
                BS: "3",
                S: "3",
                T: "3",
                W: "1",
                I: "3",
                A: "1",
                Ld: "7",
                Name: "Knight Errant",
              },
            ],
            weapons: [
              {
                name: "Lance",
                s: "S+2",
                ap: "-2",
                rules: ["Armour Bane (1). Charge turn only."],
                magical: false,
                attacks: null,
                reservedAttacks: null,
              },
            ],
            shootingWeapons: [],
            magicItems: [
              {
                name: "Errantry Banner",
                type: "banner",
                points: 30,
                effect: "",
                phases: ["combat"],
                label: "+1S on charge",
              },
            ],
            specialRules: [],
            mount: null,
            armourSave: "2+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
        ],
      }),
    );
  }

  beforeEach(() => {
    const army = buildErrantryArmy();
    saveCharacterAssignments({});
    startGame(army);
    savePhaseIndex(9); // choose-fight (combat phase)
  });

  it("shows conditional strength asterisk on Lance weapon line", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildErrantryArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const knightsCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Knights Errant"),
      ),
    );
    // Lance with S+2 at unit S3: calculated display is "S5"
    expect(knightsCard.textContent).toContain("S5");
    // Banner name and inline modifier appear in banner row
    expect(knightsCard.textContent).toContain("Errantry Banner");
    expect(knightsCard.textContent).toContain("+1S on charge");
  });
});

describe("Combat phase — character assignment", () => {
  let army;

  beforeEach(() => {
    saveCharacterAssignments({});
    army = loadArmy("bretonnia");
    startGame(army);
    savePhaseIndex(9); // choose-fight
  });

  function assignFirstCharToFirstUnit(a) {
    const chars = ["characters", "lords", "heroes"];
    const char = a.units.find((u) => chars.includes(u.category));
    const unit = a.units.find((u) => !chars.includes(u.category));
    saveCharacterAssignments({ [char.id]: unit.id });
    return { char, unit };
  }

  it("shows character name as a model label inside the host unit card", () => {
    const { char, unit } = assignFirstCharToFirstUnit(army);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const hostCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes(unit.name),
      ),
    );
    expect(hostCard).toBeTruthy();
    expect(hostCard.textContent).toContain(char.name);
  });

  it("shows character points inside the host unit card", () => {
    const { char, unit } = assignFirstCharToFirstUnit(army);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const hostCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes(unit.name),
      ),
    );
    expect(hostCard.textContent).toContain(`${char.points}pts`);
  });

  it("shows character T and W in the host unit card", () => {
    const { char, unit } = assignFirstCharToFirstUnit(army);
    const rawT = parseInt(char.stats?.[0]?.T) || 0;
    const rawW = parseInt(char.stats?.[0]?.W) || 0;
    const mount = char.mount;
    const isRiddenMonster = mount && mount.wBonus > 0;
    const effectiveT = isRiddenMonster ? rawT + mount.tBonus : rawT;
    const effectiveW = isRiddenMonster ? rawW + mount.wBonus : rawW;
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const hostCard = defined(
      findAll(combatPanel, "[data-card]").find((el) =>
        el.textContent.includes(unit.name),
      ),
    );
    if (effectiveT) expect(hostCard.textContent).toContain(`T:${effectiveT}`);
    if (effectiveW) expect(hostCard.textContent).toContain(`W:${effectiveW}`);
  });

  it("does not show assigned character as a standalone combat card", () => {
    const { char } = assignFirstCharToFirstUnit(army);
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const cards = findAll(combatPanel, "[data-card]");
    const standalone = cards.find(
      (el) =>
        el.querySelector(".text-wh-text.font-semibold")?.textContent.trim() ===
        char.name,
    );
    expect(standalone).toBeFalsy();
  });
});

describe("Charge ranges with assigned characters", () => {
  function buildChargeArmy() {
    return withCombatProfiles(
      testArmy({
        name: "Test",
        armySlug: "test",
        faction: "Test",
        points: 290,
        composition: null,
        units: [
          {
            id: "paladin-001",
            name: "Paladin",
            category: "characters",
            strength: 1,
            points: 110,
            stats: [
              {
                M: "7",
                WS: "5",
                BS: "3",
                S: "4",
                T: "4",
                W: "2",
                I: "4",
                A: "2",
                Ld: "8",
                Name: "Paladin",
              },
            ],
            weapons: [],
            shootingWeapons: [],
            magicItems: [
              {
                name: "Virtue of the Impetuous Knight",
                type: "virtue",
                points: 20,
                effect:
                  'Gains Impetuous. Increases maximum charge range by 3" and may apply +D3 modifier to Charge roll.',
                phases: [],
                chargeMod: {
                  range: 3,
                  tag: "Virtue",
                  color: "orange",
                  order: 5,
                },
              },
            ],
            specialRules: [],
            mount: null,
            armourSave: "3+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
          {
            id: "knights-001",
            name: "Knights Errant",
            category: "core",
            strength: 5,
            points: 180,
            stats: [
              {
                M: "8",
                WS: "3",
                BS: "3",
                S: "3",
                T: "3",
                W: "1",
                I: "3",
                A: "1",
                Ld: "7",
                Name: "Knight Errant",
              },
            ],
            weapons: [],
            shootingWeapons: [],
            magicItems: [],
            specialRules: [],
            mount: null,
            armourSave: "2+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
        ],
      }),
    );
  }

  beforeEach(() => {
    saveCharacterAssignments({});
    const army = buildChargeArmy();
    startGame(army);
    savePhaseIndex(4); // declare-charges
  });

  it("merges virtue charge modifier into host unit card when character is assigned", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildChargeArmy());
    saveCharacterAssignments({ "paladin-001": "knights-001" });
    renderGameScreen(army);

    const chargePanel = find(getApp(), '[data-panel="movement"]');
    const cards = findAll(chargePanel, "[data-card]");

    // Knights Errant host: M8 + 6 + 3 (virtue) = 17"
    const knightsCard = defined(
      cards.find((c) => c.textContent.includes("Knights Errant")),
    );
    expect(knightsCard).toBeTruthy();
    expect(knightsCard.textContent).toContain('17"');
    expect(knightsCard.textContent).toContain("Virtue");

    // the Paladin named as joined to the host, not as a row of its own
    expect(chargePanel.textContent?.replace(/\s+/g, " ")).toMatch(
      /Knights Errant.*Joined: Paladin/,
    );
    const paladinRow = findAll(chargePanel, "[data-row-name]").find(
      (n) =>
        n.textContent?.trim().startsWith("Paladin") &&
        !n.closest("[data-joined]"),
    );
    expect(paladinRow).toBeFalsy();
  });

  it("unassigned character still shows its own charge card", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildChargeArmy());
    saveCharacterAssignments({});
    renderGameScreen(army);

    const chargePanel = find(getApp(), '[data-panel="movement"]');
    const cards = findAll(chargePanel, "[data-card]");

    const paladinCard = defined(
      cards.find((c) => c.textContent.includes("Paladin")),
    );
    expect(paladinCard).toBeTruthy();
    // Paladin M7 + 6 + 3 (virtue own item) = 16"
    expect(paladinCard.textContent).toContain('16"');
  });
});

describe("Charge ranges — flying chariots", () => {
  beforeEach(() => {
    saveCharacterAssignments({});
    const army = loadArmy("santas-jolly-elves");
    startGame(army);
    savePhaseIndex(4); // declare-charges
  });

  it("shows Pooch Express (Lothern Skycutter) in max charge range with Fly movement", () => {
    const army = loadArmy("santas-jolly-elves");
    renderGameScreen(army);

    const chargePanel = find(getApp(), '[data-panel="movement"]');
    expect(chargePanel).toBeTruthy();

    const cards = findAll(chargePanel, "[data-card]");
    const poochCard = defined(
      cards.find((c) => c.textContent.includes("Pooch Express")),
    );
    expect(poochCard).toBeTruthy();
    // Ground: Roc M2 + 6 + Swiftstride 3 = 11"
    expect(poochCard.textContent).toContain('11"');
    // Fly: 10 + 6 + Swiftstride 3 = 19"
    expect(poochCard.textContent).toContain('19"');
  });
});

describe("Lothern Skycutter (Pooch Express) combat stats", () => {
  let army;

  beforeEach(() => {
    saveCharacterAssignments({});
    army = loadArmy("santas-jolly-elves");
    startGame(army);
    savePhaseIndex(9); // choose-fight (combat phase)
  });

  it("shows chariot body toughness T4 not crew toughness", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const cards = findAll(combatPanel, "[data-card]");
    const poochCard = defined(
      cards.find((c) => c.textContent.includes("Pooch Express")),
    );
    expect(poochCard).toBeTruthy();
    expect(poochCard.textContent).toContain("T:4");
  });

  it("shows armour save 4+", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const cards = findAll(combatPanel, "[data-card]");
    const poochCard = defined(
      cards.find((c) => c.textContent.includes("Pooch Express")),
    );
    expect(poochCard).toBeTruthy();
    expect(poochCard.textContent).toContain("4+");
  });

  it("shows Sea Guard crew with Cavalry Spear", () => {
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const cards = findAll(combatPanel, "[data-card]");
    const poochCard = defined(
      cards.find((c) => c.textContent.includes("Pooch Express")),
    );
    expect(poochCard).toBeTruthy();
    expect(poochCard.textContent).toContain("Cavalry Spear");
  });
});

describe("Combat card special rules per section", () => {
  function buildRulesArmy() {
    return withCombatProfiles(
      testArmy({
        name: "Test",
        armySlug: "test",
        faction: "Test",
        points: 290,
        composition: null,
        units: [
          {
            id: "char-001",
            name: "Lord",
            category: "lords",
            strength: 1,
            points: 150,
            stats: [
              {
                M: "4",
                WS: "6",
                BS: "3",
                S: "4",
                T: "4",
                W: "3",
                I: "5",
                A: "4",
                Ld: "9",
                Name: "Lord",
              },
            ],
            weapons: [],
            shootingWeapons: [],
            magicItems: [],
            specialRules: [
              partial({ id: "killing-blow", displayName: "Killing Blow" }),
            ],
            mount: null,
            armourSave: "3+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: true,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
          {
            id: "unit-001",
            name: "Swordsmen",
            category: "core",
            strength: 10,
            points: 140,
            stats: [
              {
                M: "4",
                WS: "4",
                BS: "3",
                S: "3",
                T: "3",
                W: "1",
                I: "4",
                A: "1",
                Ld: "7",
                Name: "Swordsman",
              },
            ],
            weapons: [
              {
                name: "Hand Weapon",
                s: "S",
                ap: "—",
                rules: [],
                magical: false,
                attacks: null,
                reservedAttacks: null,
              },
            ],
            shootingWeapons: [],
            magicItems: [],
            specialRules: [
              partial({ id: "stubborn", displayName: "Stubborn" }),
            ],
            mount: null,
            armourSave: "5+",
            ward: null,
            regen: null,
            magicResistance: null,
            poisonedAttacks: false,
            stomp: null,
            impactHits: null,
            isGeneral: false,
            isBSB: false,
            hasStandard: false,
            hasMusician: false,
            isCaster: false,
            lores: [],
            activeLore: null,
            factionLores: [],
          },
        ],
      }),
    );
  }

  beforeEach(() => {
    saveCharacterAssignments({});
    const army = buildRulesArmy();
    startGame(army);
    savePhaseIndex(9); // choose-fight (combat phase)
  });

  it("shows unit combat rules on the unit card when no characters assigned", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildRulesArmy());
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const swordCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Swordsmen"),
      ),
    );
    expect(swordCard.textContent).toContain("Stubborn");
  });

  it("shows unit combat rules in the unit section when characters are assigned", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildRulesArmy());
    saveCharacterAssignments({ "char-001": "unit-001" });
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const hostCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Swordsmen"),
      ),
    );
    expect(hostCard.textContent).toContain("Stubborn");
  });

  it("shows character combat rules in the character section when assigned", () => {
    /** @type {import("../../types").Army} */
    const army = partial(buildRulesArmy());
    saveCharacterAssignments({ "char-001": "unit-001" });
    renderGameScreen(army);
    const combatPanel = find(getApp(), '[data-panel="combat"]');
    const hostCard = defined(
      findAll(combatPanel, "[data-card]").find((c) =>
        c.textContent.includes("Swordsmen"),
      ),
    );
    expect(hostCard.textContent).toContain("Killing Blow");
  });
});

describe("Errantry Banner parsed from OWB command group", () => {
  it("Errantry Banner on a BSB is not championOnly and shows in combat card", () => {
    const army = loadArmy("forest-goblins");
    const paladin = defined(army.units.find((u) => u.name === "Paladin"));
    expect(paladin).toBeTruthy();
    const banner = defined(
      paladin.magicItems.find((i) => i.name === "Errantry Banner"),
    );
    expect(banner).toBeTruthy();
    expect(banner.championOnly).toBeFalsy();
  });
});

describe("Psychology-immune armies skip phases", () => {
  afterEach(() => vi.restoreAllMocks());

  it("Vampire Counts army skips the Rally step", () => {
    const vcArmy = loadArmy("vampire-counts");
    expect(vcArmy.skipPhases).toEqual(["rally"]);
  });

  it("skips rally phase when navigating for Vampire Counts army", () => {
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const vcArmy = loadArmy("vampire-counts");
    startGame(vcArmy);
    const subPhases = getAllSubPhases();
    const rallyIdx = subPhases.findIndex((sp) => sp.subPhase.id === "rally");
    savePhaseIndex(rallyIdx - 1);
    renderGameScreen(vcArmy);
    find(getApp(), "#next-btn").click();
    const navigatedUrl = vi.mocked(Nav.navigate).mock.calls[0][0];
    const navigatedSubPhaseId = navigatedUrl.split("/").pop();
    const navigatedIdx = subPhases.findIndex(
      (sp) => sp.subPhase.id === navigatedSubPhaseId,
    );
    expect(navigatedIdx).not.toBe(rallyIdx);
    expect(navigatedIdx).toBeGreaterThan(rallyIdx);
  });

  it("shows no Break Test panel on Choose & Fight for Vampire Counts", () => {
    const vcArmy = loadArmy("vampire-counts");
    startGame(vcArmy);
    savePhaseIndex(subPhaseToIndex("combat", "choose-fight"));
    renderGameScreen(vcArmy);
    const headings = findAll(getApp(), "h3").map((h) => h.textContent);
    expect(headings).toContain("Combat Units");
    expect(headings).not.toContain("Break Test");
  });
});

describe("Skeleton Horde army — Casket of Souls", () => {
  let army;

  beforeEach(() => {
    army = loadArmy("mc-skeleton-horde");
    startGame(army);
  });

  it("Casket of Souls is parsed as a caster", () => {
    const casket = army.units.find((u) => u.name === "Casket of Souls");
    expect(casket).toBeTruthy();
    expect(casket.isCaster).toBe(true);
    expect(casket.lores).toContain("vortex-of-souls");
  });

  it("getKnownSpells returns both bound spells without user selection", () => {
    const casket = army.units.find((u) => u.name === "Casket of Souls");
    const spells = getKnownSpells(casket, currentGame());
    expect(spells.map((s) => s.name)).toContain("Light of Death");
    expect(spells.map((s) => s.name)).toContain("Light of Protection");
  });

  it("Light of Protection appears in conjuration sub-phase", () => {
    savePhaseIndex(2); // conjuration
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Light of Protection");
  });

  it("Light of Death appears in shoot sub-phase", () => {
    savePhaseIndex(7); // shoot
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Light of Death");
  });

  it("Light of Death does not appear in conjuration sub-phase", () => {
    savePhaseIndex(2); // conjuration — magic missiles are cast in shoot
    renderGameScreen(army);
    expect(getApp().textContent).not.toContain("Light of Death");
  });
});

describe("Terror priority banner at Declare Charges", () => {
  const declareIdx = getAllSubPhases().findIndex(
    (sp) => sp.subPhase.id === "declare-charges",
  );

  function stripTerror(army) {
    for (const u of army.units) {
      u.specialRules = u.specialRules.filter(
        (r) => !/^terror$/i.test(r.displayName),
      );
      if (u.mount?.rules)
        u.mount.rules = u.mount.rules.filter((r) => r !== "Terror");
      addCombatProfile(u); // re-worked out, as when the army is read
    }
    return army;
  }

  it("shows the Terror reminder when a unit causes Terror via its special rules", () => {
    const army = stripTerror(loadArmy("bretonnian-exiles"));
    army.units[0].specialRules.push({ id: "terror", displayName: "Terror" });
    addCombatProfile(army.units[0]); // re-worked out, as when the army is read
    startGame(army);
    savePhaseIndex(declareIdx);
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Terror tests!");
  });

  it("shows the Terror reminder when a unit's mount causes Terror", () => {
    const army = loadArmy("dark-elves");
    const rider = army.units.find((u) => u.mount?.rules?.includes("Terror"));
    expect(rider).toBeTruthy();
    startGame(army);
    savePhaseIndex(declareIdx);
    renderGameScreen(army);
    expect(getApp().textContent).toContain("Terror tests!");
  });

  it("shows the reminder as a status card in the phase colour that leaves once faded", () => {
    const army = loadArmy("dark-elves");
    startGame(army);
    savePhaseIndex(declareIdx);
    renderGameScreen(army);
    const card = /** @type {HTMLElement} */ (
      getApp().querySelector(".priority-reminder")
    );
    expect(card.getAttribute("role")).toBe("status");
    expect(card.style.getPropertyValue("--reminder")).toBe(
      "var(--color-wh-phase-movement)",
    );
    const end = new Event("animationend");
    Object.assign(end, { animationName: "reminder-glow" });
    card.dispatchEvent(end);
    expect(card.isConnected).toBe(true);
    const out = new Event("animationend");
    Object.assign(out, { animationName: "reminder-out" });
    card.dispatchEvent(out);
    expect(card.isConnected).toBe(false);
  });

  it("hides the Terror reminder when nothing in the army causes Terror", () => {
    const army = stripTerror(loadArmy("dark-elves"));
    startGame(army);
    savePhaseIndex(declareIdx);
    renderGameScreen(army);
    expect(getApp().textContent).not.toContain("Terror tests!");
  });
});

describe("Choose & Fight includes Combat Result, Break Test and Pursuit", () => {
  it("has no separate Combat Result or Break Test steps", () => {
    const ids = getAllSubPhases().map((sp) => sp.subPhase.id);
    expect(ids).not.toContain("combat-result");
    expect(ids).not.toContain("break-test");
    expect(ids).not.toContain("pursuit");
  });

  it("puts Inspiring Presence and Hold Your Ground on the cards, not a Break Test panel", () => {
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(subPhaseToIndex("combat", "choose-fight"));
    renderGameScreen(army);
    const headings = findAll(getApp(), "h3").map((h) => h.textContent);
    expect(headings).toContain("Combat Units");
    expect(headings).not.toContain("Break Test");
    expect(headings).not.toContain("Static Combat Bonuses");
    // what they give, on the General's and BSB's cards, with their tags
    const lines = findAll(getApp(), "[data-info]").map((b) =>
      b.textContent.replace(/\s+/g, " ").trim(),
    );
    expect(lines.some((t) => t.includes("Inspiring Presence:"))).toBe(true);
    expect(lines.some((t) => t.includes("Hold Your Ground:"))).toBe(true);
    expect(getApp().textContent).toContain("GENERAL");
    expect(getApp().textContent).toContain("BSB");
    // nothing by the other cards' Ld: no 👑10, 🚩 or a vow's helm
    const ldBox = [...getApp().querySelectorAll("span.ml-auto")];
    expect(
      ldBox.some((b) => /\u{1F451}|\u{1F6A9}/u.test(b.textContent ?? "")),
    ).toBe(false);
    expect(ldBox.some((b) => b.querySelector("svg"))).toBe(false);
  });

  it("a unit the General and BSB have joined names them on the Rally list, with their aids", () => {
    const army = loadArmy("bretonnian-exiles");
    const general = defined(army.units.find((u) => u.isGeneral));
    const bsb = defined(army.units.find((u) => u.isBSB));
    const knights = defined(
      army.units.find((u) => /^Pegasus Knight/.test(u.name)),
    );
    saveCharacterAssignments({
      [general.id]: knights.id,
      [bsb.id]: knights.id,
    });
    startGame(army);
    savePhaseIndex(subPhaseToIndex("strategy", "rally"));
    renderGameScreen(army);
    // the unit's row, then each character's after a Joined: strip
    const panel = defined(
      findAll(getApp(), "main [data-panel]").find((el) =>
        /Rally Leadership/.test(el.textContent ?? ""),
      ),
    );
    const text = (panel.textContent ?? "").replace(/\s+/g, " ");
    expect(text).toMatch(
      new RegExp(
        `Pegasus Knights.*Joined: ${general.name}.*Joined: ${bsb.name}`,
      ),
    );
    const joined = (/** @type {string} */ name) =>
      findAll(panel, "[data-joined] [data-row-name]")
        .find((n) => n.textContent?.startsWith(name))
        ?.closest("[data-card]");
    expect(
      joined(general.name)?.querySelector(
        '[data-info="aid:inspiring-presence"]',
      ),
    ).toBeTruthy();
    expect(
      joined(bsb.name)?.querySelector('[data-info="aid:hold-your-ground"]'),
    ).toBeTruthy();
  });

  it("names the General's and BSB's aids on the Rally list, as links to their rules", () => {
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(subPhaseToIndex("strategy", "rally"));
    renderGameScreen(army);
    const link = (key) =>
      /** @type {HTMLElement | null} */ (
        getApp().querySelector(`button[data-info="aid:${key}"]`)
      );
    // the aid is a chip; its role's icon is by the name
    expect(link("inspiring-presence")?.textContent?.trim()).toBe(
      "Inspiring Presence",
    );
    expect(link("hold-your-ground")?.textContent?.trim()).toBe(
      "Hold Your Ground",
    );
    const rowOf = (/** @type {string} */ key) =>
      link(key)?.closest("[data-row]")?.querySelector("[data-row-name]");
    expect(rowOf("inspiring-presence")?.textContent).toContain("\u{1F451}");
    expect(rowOf("hold-your-ground")?.textContent).toContain("\u{1F6A9}");
    // one of each: none by the other units' Ld
    expect(
      getApp().querySelectorAll('[data-info="aid:inspiring-presence"]'),
    ).toHaveLength(1);
    expect(
      getApp().querySelectorAll('[data-info="aid:hold-your-ground"]'),
    ).toHaveLength(1);
    // the General slain: their crown stays, the aid goes
    const general = defined(army.units.find((u) => u.isGeneral));
    saveUnitStatus(general.id, "destroyed", true);
    renderGameScreen(army);
    expect(link("inspiring-presence")).toBeNull();
    expect(getApp().querySelector('[title="General"]')).toBeTruthy();
  });

  it("shows Leadership next to T and W on each combat card", () => {
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(subPhaseToIndex("combat", "choose-fight"));
    renderGameScreen(army);
    const baron = defined(
      findAll(getApp(), "[data-card]").find((el) =>
        el.textContent.includes("Baron"),
      ),
    );
    const ld = baron.querySelector('[title="Leadership"]');
    expect(ld?.textContent).toMatch(/Ld\s*9/);
  });
});

describe("blast template tool on the game screens", () => {
  it("has a template button in the header", () => {
    const army = loadArmy("bretonnian-exiles");
    startGame(army);
    savePhaseIndex(0);
    renderGameScreen(army);
    expect(getApp().querySelector("header [data-blast-template]")).toBeTruthy();
  });

  it('gives a stone thrower a 3" template shortcut, and a cannon none', () => {
    const army = loadArmy("bretonnian-exiles");
    const bombards = army.units.filter((u) => u.name === "Bombard");
    bombards[0].shootingWeapons = [
      partial({
        name: "Rock Lobber",
        range: '12"-48"',
        s: "3(6)",
        ap: "-1",
        rules: ['Bombardment (3" blast)'],
        noBS: true,
      }),
    ];
    startGame(army);
    savePhaseIndex(subPhaseToIndex("shooting", "shoot"));
    renderGameScreen(army);
    const shortcuts = getApp().querySelectorAll("main [data-blast-template]");
    expect(shortcuts).toHaveLength(1);
    expect(
      /** @type {HTMLElement} */ (shortcuts[0]).dataset.blastTemplate,
    ).toBe("3");
  });
});

describe("weapons from unit names and rule qualifiers", () => {
  it("Doomfire Warlocks don't get the Hellcannon's Doomfire", () => {
    const army = loadArmy("dark-elves");
    const warlocks = defined(
      army.units.find((u) => /Doomfire Warlock/.test(u.name)),
    );
    expect(warlocks).toBeTruthy();
    expect(warlocks.shootingWeapons.map((w) => w.name)).not.toContain(
      "Doomfire",
    );
  });
});

describe("Combat phase with a Death Hag", () => {
  it("shows the gift taken (Rune of Khaine), not the Gifts of Khaine choice", () => {
    const army = loadArmy("de-renegade-draft");
    startGame(army);
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const text = getApp().textContent;
    expect(text).not.toMatch(/Gifts of Khaine/);
    expect(text).toMatch(/Rune of Khaine/);
  });
});

describe("Magic items on combat cards", () => {
  it("are in the magic purple, with an icon by kind", () => {
    const army = loadArmy("exiles-correct");
    startGame(army);
    savePhaseIndex(9); // choose-fight
    renderGameScreen(army);
    const items = [...getApp().querySelectorAll('[data-info^="item:"]')];
    const helm = items.find((b) =>
      /Gromril Great Helm/.test(b.textContent ?? ""),
    );
    expect(helm?.className).toContain("text-wh-item");
    expect(helm?.textContent).toMatch(/^🛡️ Gromril Great Helm/u);
    // a magic weapon's name in its weapon row, too
    const axe = items.find((b) => /^Frontier Axe$/.test(b.textContent ?? ""));
    expect(axe?.className).toContain("text-wh-item");
  });
});

describe("Start of Turn with nothing on it (Lizardmen, round 1)", () => {
  it("a game saved there opens at the first step that has something", () => {
    const army = loadArmy("lizardmen");
    startGame(army);
    savePhaseIndex(0); // start-of-turn
    renderGameScreen(army);
    expect(find(getApp(), "main h2").textContent).not.toBe("Start of Turn");
    expect(getPhaseIndex()).toBeGreaterThan(0);
    expect(window.location.pathname).not.toMatch(/start-of-turn/);
  });

  it("Back from the first step isn't an empty Start of Turn: it's greyed out on the first turn", () => {
    const army = loadArmy("lizardmen");
    startGame(army); // you go first: round 1 has no earlier turn
    savePhaseIndex(1); // command
    renderGameScreen(army);
    expect(find(getApp(), "#prev-btn").hasAttribute("disabled")).toBe(true);
  });

  it("…and goes to the opponent's turn when they went first", () => {
    const army = loadArmy("lizardmen");
    startGame(army, "opponent");
    savePhaseIndex(1); // command
    renderGameScreen(army);
    expect(find(getApp(), "#prev-btn").textContent).toContain("Opponent Turn");
  });
});
