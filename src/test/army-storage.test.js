import { defined } from "./typed.js";
import { byId } from "../dom.js";
import { describe, it, expect, afterEach } from "vitest";
import { importArmy, loadStoredArmy, parseArmyList } from "../army.js";
import {
  getArmySource,
  saveArmySource,
  clearArmy,
  saveChosenLores,
  saveSupplementVersion,
  saveFirstTurn,
  saveCharacterAssignments,
  saveFormationWidth,
  saveScenarioOptions,
  saveSpellSelections,
  saveActiveLibraryId,
  getActiveLibraryId,
  hasGameInProgress,
  clearAll,
  STORAGE_VERSION,
} from "../state.js";
import { addArmy, listEntries } from "../library.js";
import { renderLibraryScreen } from "../screens/library.js";
import lizardmenJson from "./fixtures/lizardmen.owb.json";
import deRenegadeDraftJson from "./fixtures/de-renegade-draft.owb.json";

describe("army storage — raw file is stored and re-parsed on load", () => {
  afterEach(() => saveSupplementVersion("de-renegade", "v1.5"));

  it("stores the original file, not the parsed army", () => {
    importArmy(lizardmenJson);
    expect(getArmySource()).toEqual(lizardmenJson);
  });

  it("loads the same army that a fresh parse produces (OWB)", () => {
    importArmy(lizardmenJson);
    expect(loadStoredArmy()).toEqual(parseArmyList(lizardmenJson));
  });

  it("rejects a New Recruit file with a message pointing to Old World Builder", () => {
    const newRecruitFile = { roster: { forces: [{ selections: [] }] } };
    expect(() => importArmy(newRecruitFile)).toThrow(/Old World Builder/);
    expect(() => importArmy(newRecruitFile)).toThrow(/New Recruit/);
  });

  it("picks up settings changed after import without re-importing", () => {
    // War Hydra Stomp differs between stable and draft supplement rules.
    const hydraStomp = () =>
      defined(
        defined(loadStoredArmy()).units.find((u) =>
          u.id.startsWith("war-hydra"),
        ),
      ).stomp;

    importArmy(deRenegadeDraftJson);
    const stable = hydraStomp();
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    expect(hydraStomp()).toBe("D3+1");
    expect(stable).not.toBe("D3+1");
  });

  it("re-applies the chosen core lore after re-parsing", () => {
    const army = importArmy(lizardmenJson);
    const caster = defined(army.units.find((u) => u.lores?.length > 1));
    const other = defined(caster.lores.find((l) => l !== caster.activeLore));
    saveChosenLores(caster.id, [other]);
    const loaded = defined(
      defined(loadStoredArmy()).units.find((u) => u.id === caster.id),
    );
    expect(loaded.activeLore).toBe(other);
  });

  it("returns null once the army is cleared", () => {
    importArmy(lizardmenJson);
    clearArmy();
    expect(getArmySource()).toBeNull();
    expect(loadStoredArmy()).toBeNull();
  });

  it("keeps the current army if a new file fails to parse", () => {
    importArmy(lizardmenJson);
    expect(() => importArmy({ not: "an army" })).toThrow();
    expect(getArmySource()).toEqual(lizardmenJson);
  });

  it("clears a stored army that no longer parses, and tells the user on the army library", async () => {
    saveArmySource({ not: "an army" });
    expect(loadStoredArmy()).toBeNull();
    expect(getArmySource()).toBeNull();

    await renderLibraryScreen();
    expect(byId("app").textContent).toContain("Please re-upload your army");
  });
});

describe("the active library entry and a game in progress", () => {
  it("no game is in progress right after importing an army", async () => {
    const { loadArmy } = await import("./helpers.js");
    loadArmy("dark-elves");
    expect(hasGameInProgress()).toBe(false);
  });

  it.each([
    ["a first turn", () => saveFirstTurn("you")],
    [
      "a character joined to a unit",
      () => saveCharacterAssignments({ a: "b" }),
    ],
    ["a formation width", () => saveFormationWidth("u", 5)],
    ["scenario options", () => saveScenarioOptions({})],
    ["a spell chosen", () => saveSpellSelections({ u: { fireball: true } })],
    ["a lore chosen", () => saveChosenLores("u", ["lore-of-fire"])],
  ])("a game is in progress after %s", (_, set) => {
    importArmy(lizardmenJson);
    saveSpellSelections({ u: {} });
    set();
    expect(hasGameInProgress()).toBe(true);
  });

  it("remembers which library entry is being played; clearAll forgets", () => {
    saveActiveLibraryId("army-1");
    expect(getActiveLibraryId()).toBe("army-1");
    clearAll();
    expect(getActiveLibraryId()).toBeNull();
  });

  it("the storage version is 14", () => {
    expect(STORAGE_VERSION).toBe("14");
  });

  it("a full wipe of saved games leaves the army library", async () => {
    const entry = await addArmy(lizardmenJson);
    clearAll();
    expect((await listEntries()).map((e) => e.id)).toEqual([entry.id]);
  });
});
