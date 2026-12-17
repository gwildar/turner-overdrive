import { defined, testArmy, testUnit } from "./typed.js";
import { find } from "../dom.js";
import { describe, it, expect, beforeEach } from "vitest";
import { buildCombatEntries } from "../combat/rules/combat-data.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import {
  hasPrayed,
  wardWithBlessing,
  BLESSING_WARD,
} from "../combat/rules/blessing.js";
import { renderFirstTurnScreen } from "../screens/first-turn.js";
import {
  savePrayed,
  saveBlessingLost,
  saveCharacterAssignments,
  resetGame,
  currentGame,
} from "../state.js";
import { resolveSpecialRules } from "../parsers/resolve.js";
import { getApp, loadArmy } from "./helpers.js";

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

const card = (army, name) =>
  defined(
    buildCombatEntries(army, currentGame()).find((c) => c.unitName === name),
  );

describe("Blessings of the Lady", () => {
  it("Bretonnia prays by default; the Exiles can't pray", () => {
    expect(hasPrayed(loadArmy("bretonnia"), currentGame())).toBe(true);
    expect(hasPrayed(loadArmy("bretonnian-exiles"), currentGame())).toBe(false);
  });

  it("praying: knights show the 6+ (5+ vs S5+) ward, with a toggle", () => {
    const army = loadArmy("bretonnia");
    const knights = card(army, "Knight of the Realm");
    expect(knights.ward).toBe(BLESSING_WARD);
    expect(knights.blessing).toMatchObject({ has: true, earned: false });
    expect(renderCombatWeaponsContext(army)).toContain("data-blessing-unit");
  });

  it("not praying: no ward, no toggle", () => {
    const army = loadArmy("bretonnia"); // (loading clears saved choices)
    savePrayed(false);
    const knights = card(army, "Knight of the Realm");
    expect(knights.ward).toBeNull();
    expect(knights.blessing).toBeNull();
  });

  it("a unit that flees loses it: no ward, toggle shows it lost", () => {
    const army = loadArmy("bretonnia");
    const id = card(army, "Knight of the Realm").unitId;
    saveBlessingLost(id, true);
    const knights = defined(
      buildCombatEntries(army, currentGame()).find((c) => c.unitId === id),
    );
    expect(knights.ward).toBeNull();
    expect(knights.blessing).toMatchObject({ has: false, lost: true });
    // a new game: blessed again
    resetGame();
    expect(
      defined(
        buildCombatEntries(army, currentGame()).find((c) => c.unitId === id),
      ).blessing,
    ).toMatchObject({ has: true });
  });

  it("Grail Vow: always blessed, without praying, and no toggle", () => {
    const army = loadArmy("bretonnia");
    savePrayed(false);
    const grail = card(army, "Grail Knight");
    expect(grail.ward).toBe("6+ (5+ vs S5+)");
    expect(grail.blessing).toBeNull();
  });

  it("Warriors of Faith's 5+ needs the Blessing", () => {
    const questing = testUnit({
      id: "q.1",
      name: "Questing Knights",
      specialRules: resolveSpecialRules(
        "Blessings of the Lady, The Questing Vow, Warriors of Faith",
      ),
      magicItems: [],
      ward: "5+",
    });
    const army = testArmy({ composition: "questing-host", units: [questing] });
    expect(wardWithBlessing(army, questing, currentGame())).toBe("5+");
    savePrayed(false);
    expect(wardWithBlessing(army, questing, currentGame())).toBeNull();
  });
});

describe("First Turn screen", () => {
  it("Bretonnia: pray is ticked, and You can't go first", () => {
    renderFirstTurnScreen(loadArmy("bretonnia"));
    const toggle = /** @type {HTMLInputElement} */ (
      getApp().querySelector("#pray-toggle")
    );
    expect(toggle.checked).toBe(true);
    expect(find(getApp(), "#first-you-btn").hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("Exiles: no prayer (Reclaimed Glory)", () => {
    renderFirstTurnScreen(loadArmy("bretonnian-exiles"));
    expect(getApp().querySelector("#pray-toggle")).toBeNull();
    expect(find(getApp(), "#first-you-btn").hasAttribute("disabled")).toBe(
      false,
    );
  });

  it("other armies: no prayer", () => {
    renderFirstTurnScreen(loadArmy("dark-elves"));
    expect(getApp().querySelector("#pray-toggle")).toBeNull();
  });
});

describe("combat card items", () => {
  it("arcane items aren't repeated in the card's item list", () => {
    const html = renderCombatWeaponsContext(loadArmy("bretonnian-exiles"));
    const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text).not.toMatch(/Lore Familiar/);
  });
});

describe("Exiles: Reclaimed Glory", () => {
  it("knights start without the Blessing, earn it, then can lose it", async () => {
    const { saveBlessingGained } = await import("../state.js");
    const army = loadArmy("bretonnian-exiles");
    const pegasi = () => card(army, "Pegasus Knight");
    expect(pegasi().ward).toBeNull();
    expect(pegasi().blessing).toEqual({
      has: false,
      lost: false,
      earned: true,
    });
    saveBlessingGained(pegasi().unitId);
    expect(pegasi().ward).toBe(BLESSING_WARD);
    expect(defined(pegasi().blessing).has).toBe(true);
    saveBlessingLost(pegasi().unitId, true);
    expect(pegasi().ward).toBeNull();
    expect(pegasi().blessing).toEqual({
      has: false,
      lost: true,
      earned: true,
    });
  });
});
