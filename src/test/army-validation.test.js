import { owbList, partial, testArmy } from "./typed.js";
import { describe, it, expect } from "vitest";
import { validateArmy } from "../army-validation.js";
import { loadArmy } from "./helpers.js";
import bretonnianExilesJson from "./fixtures/bretonnian-exiles.owb.json";
import bretonniaJson from "./fixtures/bretonnia.owb.json";
import { convertArmyFile, parseArmyList } from "../army.js";
import fs from "node:fs";
import darkElvesFinal from "./fixtures/dark-elves-final.bb.json";

describe("validateArmy", () => {
  it("returns empty array for a clean dark-elves army", () => {
    const army = loadArmy("dark-elves");
    const rawJson = {
      game: "the-old-world",
      characters: [],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, army)).toEqual([]);
  });
});

describe("checkShieldInMultipleArrays", () => {
  it("warns when shield appears in both equipment and options arrays (both active)", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [{ name_en: "Shield", active: true }],
          armor: [{ name_en: "Heavy armour", active: true }],
          options: [{ name_en: "Shield", active: true }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, testArmy({ units: [] }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0].unitName).toBe("Baron");
    expect(warnings[0].message).toContain(
      "Shield appears in multiple data fields",
    );
  });

  it("does not warn when shield is only in one array", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [],
          armor: [{ name_en: "Heavy armour", active: true }],
          options: [{ name_en: "Shield", active: true }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });

  it("does not count inactive equipment entries as a shield array", () => {
    // 'Great weapons (replace shields)' with active: null should not count
    /** @type {import("../parsers/types").OwbList} */
    const rawJson = partial({
      game: "the-old-world",
      core: [
        {
          name_en: "Grave Guard",
          equipment: [
            { name_en: "Great weapons (replace shields)", active: null },
          ],
          armor: [],
          options: [{ name_en: "Shields", active: true }],
        },
      ],
      characters: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    });
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });
});

describe("checkBardingWithoutMount", () => {
  it("warns when barding is active but no non-foot mount is selected", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [],
          armor: [],
          options: [{ name_en: "Barding", active: true }],
          mounts: [
            { name_en: "On foot", active: true },
            { name_en: "Barded Warhorse", active: false },
          ],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, testArmy({ units: [] }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0].unitName).toBe("Baron");
    expect(warnings[0].message).toContain(
      "Barding equipped but no mount is active",
    );
  });

  it("does not warn when barding is active and a mount is selected", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [],
          armor: [],
          options: [{ name_en: "Barding", active: true }],
          mounts: [
            { name_en: "On foot", active: false },
            { name_en: "Barded Warhorse", active: true },
          ],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });

  it("does not warn for fixed cavalry with no mounts[] array", () => {
    // Blood Knights, Knights Errant, etc. have barding in armor but no mounts[] choice
    const rawJson = {
      game: "the-old-world",
      core: [
        {
          name_en: "Blood Knights",
          equipment: [],
          armor: [{ name_en: "Full plate armour, Barding", active: true }],
          options: [],
          mounts: [],
        },
      ],
      characters: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });
});

describe("checkMagicWeaponWithMundane", () => {
  it("warns when magic weapon is equipped alongside an active non-hand mundane weapon", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [
            { name_en: "Hand weapon", active: true },
            { name_en: "Lance", active: true },
          ],
          armor: [],
          options: [],
          items: [{ selected: [{ type: "weapon", name_en: "Frontier Axe" }] }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, testArmy({ units: [] }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0].unitName).toBe("Baron");
    expect(warnings[0].message).toContain("Lance");
    expect(warnings[0].message).toContain(
      "only the magic weapon is used in combat",
    );
  });

  it("does not warn when magic weapon is alongside only a hand weapon", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [{ name_en: "Hand weapon", active: true }],
          armor: [],
          options: [],
          items: [{ selected: [{ type: "weapon", name_en: "Frontier Axe" }] }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });

  it("does not warn when unit has no magic weapon", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Baron",
          equipment: [{ name_en: "Lance", active: true }],
          armor: [],
          options: [],
          items: [{ selected: [{ type: "talisman", name_en: "Lucky Charm" }] }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });
});

describe("checkMagicShieldWithMundane", () => {
  it("warns when a magic shield item is selected alongside an active mundane shield", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Dark Elf Master",
          equipment: [],
          armor: [],
          options: [{ name_en: "Shield", active: true }],
          items: [
            { selected: [{ type: "armor", name_en: "Charmed Shield*" }] },
          ],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, testArmy({ units: [] }));
    expect(warnings).toHaveLength(1);
    expect(warnings[0].unitName).toBe("Dark Elf Master");
    expect(warnings[0].message).toContain("Charmed Shield*");
    expect(warnings[0].message).toContain("Shield");
  });

  it("does not warn when unit has a magic shield but no mundane shield", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Dark Elf Master",
          equipment: [],
          armor: [],
          options: [],
          items: [
            { selected: [{ type: "armor", name_en: "Charmed Shield*" }] },
          ],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });

  it("does not warn when unit has a mundane shield but no magic shield", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [
        {
          name_en: "Dark Elf Master",
          equipment: [],
          armor: [],
          options: [{ name_en: "Shield", active: true }],
          items: [{ selected: [{ type: "armor", name_en: "Lucky Charm" }] }],
        },
      ],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    expect(validateArmy(rawJson, testArmy({ units: [] }))).toEqual([]);
  });
});

describe("checkNoStatProfile", () => {
  it("warns for a parsed unit with no stats", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const army = testArmy({ units: [{ name: "Mysterious Unit", stats: [] }] });
    const warnings = validateArmy(rawJson, army);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].unitName).toBe("Mysterious Unit");
    expect(warnings[0].message).toContain("No stat profile found");
  });

  it("does not warn for units with stats", () => {
    const rawJson = {
      game: "the-old-world",
      characters: [],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const army = loadArmy("dark-elves");
    const warnings = validateArmy(rawJson, army);
    const statWarnings = warnings.filter((w) =>
      w.message.includes("No stat profile"),
    );
    expect(statWarnings).toHaveLength(0);
  });
});

describe("checkExilesMissingVow", () => {
  it("warns for vow-eligible units in an Exiles army with no active vow", () => {
    const army = parseArmyList(bretonnianExilesJson);
    const warnings = validateArmy(owbList(bretonnianExilesJson), army);
    const vowWarnings = warnings.filter((w) =>
      w.message.includes("No vow is active"),
    );
    // "Knights of the Realm on Foot" has vow options but none active
    expect(
      vowWarnings.some((w) => w.unitName === "Knights of the Realm on Foot"),
    ).toBe(true);
  });

  it("does not warn for vow-eligible units that have an active vow", () => {
    const army = parseArmyList(bretonnianExilesJson);
    const warnings = validateArmy(owbList(bretonnianExilesJson), army);
    const vowWarnings = warnings.filter((w) =>
      w.message.includes("No vow is active"),
    );
    // Baron has "The Exile's Vow" active — should not warn
    expect(vowWarnings.some((w) => w.unitName === "Baron")).toBe(false);
  });

  it("does not warn for non-vow units in the Exiles army", () => {
    const army = parseArmyList(bretonnianExilesJson);
    const warnings = validateArmy(owbList(bretonnianExilesJson), army);
    const vowWarnings = warnings.filter((w) =>
      w.message.includes("No vow is active"),
    );
    // Peasant Bowmen have no vow options — must not appear
    expect(vowWarnings.some((w) => w.unitName === "Peasant Bowmen")).toBe(
      false,
    );
  });

  it("does not warn for non-Exiles armies", () => {
    const army = loadArmy("dark-elves");
    const rawJson = {
      game: "the-old-world",
      armyComposition: "dark-elves",
      characters: [],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, army);
    const vowWarnings = warnings.filter((w) =>
      w.message.includes("No vow is active"),
    );
    expect(vowWarnings).toHaveLength(0);
  });
});

describe("checkPeasantBowmenSkirmishers", () => {
  it("warns for Peasant Bowmen without Skirmishers active", () => {
    const army = parseArmyList(bretonniaJson);
    const warnings = validateArmy(owbList(bretonniaJson), army);
    const skirmWarnings = warnings.filter((w) =>
      w.message.includes("Skirmishers"),
    );
    expect(skirmWarnings.some((w) => w.unitName === "Peasant Bowmen")).toBe(
      true,
    );
  });

  it("does not warn for Peasant Bowmen with Skirmishers active", () => {
    const json = owbList({
      ...bretonniaJson,
      core: bretonniaJson.core.map((u) =>
        u.name_en === "Peasant Bowmen"
          ? {
              ...u,
              options: (u.options || []).map((o) =>
                o.name_en === "Skirmishers" ? { ...o, active: true } : o,
              ),
            }
          : u,
      ),
    });
    const army = parseArmyList(json);
    const warnings = validateArmy(json, army);
    const skirmWarnings = warnings.filter((w) =>
      w.message.includes("Skirmishers"),
    );
    expect(skirmWarnings.some((w) => w.unitName === "Peasant Bowmen")).toBe(
      false,
    );
  });

  it("does not warn for armies with no Peasant Bowmen", () => {
    const army = loadArmy("dark-elves");
    const rawJson = {
      game: "the-old-world",
      characters: [],
      core: [],
      special: [],
      rare: [],
      mercenaries: [],
      allies: [],
    };
    const warnings = validateArmy(rawJson, army);
    expect(
      warnings.filter((w) => w.message.includes("Skirmishers")),
    ).toHaveLength(0);
  });
});

describe("checkPeasantBowmenSkirmishers", () => {
  it("warns once for two Peasant Bowmen units without Skirmishers", () => {
    const army = parseArmyList(bretonnianExilesJson);
    const warnings = validateArmy(owbList(bretonnianExilesJson), army).filter(
      (w) => w.message.includes("Skirmishers"),
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0].message).toContain("either unit");
  });
});

describe("checkUnknownChoices", () => {
  /** A Battle Builder list's warnings about choices the app doesn't know @param {any} file */
  const unknownIn = async (file) => {
    const list = await convertArmyFile(file);
    return validateArmy(list, parseArmyList(list)).filter((w) =>
      w.message.includes("doesn't know"),
    );
  };

  it("names a Battle Builder unit's option and item, once for units alike", async () => {
    const file = structuredClone(/** @type {any} */ (darkElvesFinal));
    for (const u of file.units) {
      if (!u.unitEntryId.endsWith("/dark-riders")) continue;
      u.selectedOptions.push({
        groupId: "new-group",
        optionId: "smoke-<bombs",
      });
      u.traitIds = ["tow/dark-elves-magic-items/new-banner"];
    }
    const warnings = await unknownIn(file);
    expect(warnings.map((w) => w.unitName)).toEqual([
      "Dark Riders",
      "Dark Riders",
    ]);
    expect(warnings[0].message).toContain("Smoke Bombs");
    expect(warnings[1].message).toContain("New Banner");
  });

  const files = fs
    .readdirSync("src/test/fixtures")
    .filter((f) => f.endsWith(".bb.json"));
  it.each(files)("%s has none", async (f) => {
    const file = JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8"));
    expect(await unknownIn(file)).toEqual([]);
  });
});
