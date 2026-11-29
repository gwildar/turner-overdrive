import { describe, it, expect, beforeEach } from "vitest";
import { buildCombatEntries } from "../context/combat-data.js";
import { renderCombatWeaponsContext } from "../context/combat-weapons.js";
import {
  hasPrayed,
  wardWithBlessing,
  BLESSING_WARD,
} from "../context/blessing.js";
import { renderFirstTurnScreen } from "../screens/first-turn.js";
import {
  savePrayed,
  saveBlessingLost,
  saveCharacterAssignments,
  resetGame,
} from "../state.js";
import { resolveSpecialRules } from "../parsers/resolve.js";
import { getApp, loadArmy } from "./helpers.js";

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

const card = (army, name) =>
  buildCombatEntries(army).find((c) => c.unitName === name);

describe("Blessings of the Lady", () => {
  it("Bretonnia prays by default; the Exiles don't", () => {
    expect(hasPrayed(loadArmy("bretonnia"))).toBe(true);
    expect(hasPrayed(loadArmy("bretonnian-exiles"))).toBe(false);
  });

  it("praying: knights show the 6+ (5+ vs S5+) ward, with a toggle", () => {
    const army = loadArmy("bretonnia");
    const knights = card(army, "Knight of the Realm");
    expect(knights.ward).toBe(BLESSING_WARD);
    expect(knights.blessing).toEqual({ has: true });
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
    const knights = buildCombatEntries(army).find((c) => c.unitId === id);
    expect(knights.ward).toBeNull();
    expect(knights.blessing).toEqual({ has: false });
    // a new game: blessed again
    resetGame();
    expect(
      buildCombatEntries(army).find((c) => c.unitId === id).blessing,
    ).toEqual({ has: true });
  });

  it("Grail Vow: always blessed, without praying, and no toggle", () => {
    const army = loadArmy("bretonnia");
    savePrayed(false);
    const grail = card(army, "Grail Knight");
    expect(grail.ward).toBe("6+ (5+ > S5)");
    expect(grail.blessing).toBeNull();
  });

  it("Warriors of Faith's 5+ needs the Blessing", () => {
    const questing = {
      id: "q.1",
      name: "Questing Knights",
      specialRules: resolveSpecialRules(
        "Blessings of the Lady, The Questing Vow, Warriors of Faith",
      ),
      magicItems: [],
      ward: "5+",
    };
    const army = { composition: "questing-host", units: [questing] };
    expect(wardWithBlessing(army, questing)).toBe("5+");
    savePrayed(false);
    expect(wardWithBlessing(army, questing)).toBeNull();
  });
});

describe("First Turn screen", () => {
  it("Bretonnia: pray is ticked, and You can't go first", () => {
    renderFirstTurnScreen(loadArmy("bretonnia"));
    const toggle = /** @type {HTMLInputElement} */ (
      getApp().querySelector("#pray-toggle")
    );
    expect(toggle.checked).toBe(true);
    expect(
      getApp().querySelector("#first-you-btn").hasAttribute("disabled"),
    ).toBe(true);
  });

  it("Exiles: not ticked by default; ticking it disables You", () => {
    const army = loadArmy("bretonnian-exiles");
    renderFirstTurnScreen(army);
    const toggle = /** @type {HTMLInputElement} */ (
      getApp().querySelector("#pray-toggle")
    );
    expect(toggle.checked).toBe(false);
    toggle.checked = true;
    toggle.dispatchEvent(new Event("change"));
    expect(
      getApp().querySelector("#first-you-btn").hasAttribute("disabled"),
    ).toBe(true);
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
