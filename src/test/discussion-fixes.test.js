import { defined, findAll } from "./typed.js";
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { parseArmyList } from "../army.js";
import { renderCombatWeaponsContext } from "../combat/views/combat-card.js";
import { getAllSubPhases } from "../phases.js";
import catalog from "../data/battle-builder-catalog.json";
import { bbToList } from "../parsers/from-battle-builder.js";

describe("Troll Vomit (discussion #22)", () => {
  it("is one bonus attack that hits automatically, beside the Troll's own", () => {
    const army = parseArmyList(
      JSON.parse(fs.readFileSync("src/test/fixtures/trolls.owb.json", "utf8")),
    );
    const d = document.createElement("div");
    d.innerHTML = renderCombatWeaponsContext(army);
    const card = defined(
      findAll(d, "[data-card]").find((c) => /Stone Troll/.test(c.textContent)),
    );
    const rows = findAll(card, "[data-weapon]").map((t) =>
      t.textContent.replace(/\s+/g, " ").trim(),
    );
    expect(rows.some((r) => /^I\d A3 WS3 .*Hand Weapon/.test(r))).toBe(true);
    expect(rows.some((r) => /^I\d A1 Auto S3 AP-2 Troll Vomit/.test(r))).toBe(
      true,
    );
  });
});

describe("Compulsory Moves (discussion #20)", () => {
  it("a unit still fleeing continues along its path, straight ahead", () => {
    const step = defined(
      getAllSubPhases().find((s) => s.subPhase.id === "compulsory-moves"),
    ).subPhase;
    expect(step.pinnedRule).toMatch(/2D6"/);
    expect(step.pinnedRule).toMatch(/straight ahead/);
    expect(step.pinnedRule).toMatch(/previous path/);
    expect(step.pinnedRule).not.toMatch(/^Fleeing units move/);
  });
});

describe("Fear test before charging (discussion #19)", () => {
  const load = (f) =>
    parseArmyList(
      JSON.parse(fs.readFileSync(`src/test/fixtures/${f}`, "utf8")),
    );

  it("knows who is immune: causes Fear or Terror, or Immune to Psychology", async () => {
    const { fearImmunity } = await import("../movement/rules/charge.js");
    const trolls = load("trolls.owb.json");
    const by = (name) => defined(trolls.units.find((u) => u.name === name));
    expect(fearImmunity(by("Stone Troll"))).toBe("causes Fear");
    expect(fearImmunity(by("Kevin (Giant)"))).toBe("Immune to Psychology");
    expect(fearImmunity(by("Berk's Boyz (Orc Mob)"))).toBeNull();
    const de = load("dark-elves.owb.json");
    expect(
      fearImmunity(
        defined(de.units.find((u) => u.name === "Dark Elf Dreadlord")),
      ),
    ).toBe("causes Terror");
  });

  it("your charge panel explains the test and marks the immune", async () => {
    const { renderChargeContext } = await import("../movement/views/charge.js");
    const d = document.createElement("div");
    d.innerHTML = renderChargeContext(load("trolls.owb.json"));
    expect(d.textContent).toMatch(/takes a Leadership test first/);
    expect(d.textContent).toMatch(/No Fear test \(causes Fear\)/);
    // their charges (folded): your units' Fear tests don't apply
    d.innerHTML = renderChargeContext(load("trolls.owb.json"), {
      folded: true,
    });
    expect(d.textContent).not.toMatch(/No Fear test/);
  });
});

describe("rules used in the Command sub-phase are on the Command step", () => {
  it("Goad Beast and the Horn of Isha", async () => {
    const { findAnyRule } = await import("../data/special-rules.js");
    for (const id of ["goad beast", "horn of isha"]) {
      const ids = defined(findAnyRule(id)).phases.map((p) =>
        typeof p === "string" ? p : p.subPhaseId,
      );
      expect(ids, id).toEqual(["command"]);
    }
  });
});

describe("Honour Thy King's bonuses", () => {
  it("are the three the rule gives (tow.whfb.app/special-rules/honour-thy-king)", async () => {
    const { COMMAND_BUFFS } = await import("../data/buffs.js");
    expect(
      defined(COMMAND_BUFFS["honour thy king"].choices).map(([n]) => n),
    ).toEqual(["Hasty Advance", "Finest Warriors", "Swiftest Swords"]);
  });
});

describe("weapons that take one of a monster's attacks", () => {
  const rowsOf = (file, name) => {
    const army = parseArmyList(
      bbToList(
        JSON.parse(fs.readFileSync(`src/test/fixtures/${file}`, "utf8")),
        catalog,
      ),
    );
    const d = document.createElement("div");
    d.innerHTML = renderCombatWeaponsContext(army);
    const card = defined(
      findAll(d, "[data-card]").find((c) => c.textContent.includes(name)),
    );
    return findAll(card, "[data-weapon]").map((t) =>
      t.textContent.replace(/\s+/g, " ").trim(),
    );
  };

  it("a Wyvern's Venomous Tail must take one: Claws A2, Tail A1", () => {
    const rows = rowsOf("chaos-dwarfs.bb.json", "Wyvern");
    expect(rows.some((r) => /^I3 A2 .*Wicked Claws/.test(r))).toBe(true);
    expect(rows.some((r) => /^I3 A1 .*Venomous Tail/.test(r))).toBe(true);
  });

  it("a Bale Taurus may use its Goring Horns for one: Hooves A3/4, Horns A1/0", () => {
    const rows = rowsOf("chaos-dwarfs.bb.json", "Bale Taurus");
    expect(rows.some((r) => /^I3 A3\/4 .*Trampling Hooves/.test(r))).toBe(true);
    expect(rows.some((r) => /^I3 A1\/0 .*Goring Horns/.test(r))).toBe(true);
  });
});
