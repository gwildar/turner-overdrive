/** What the rules do in a fight, in every version an army is played under */
import { describe, it, expect } from "vitest";
import { findRule, CORE_RULES } from "../../data/special-rules.js";
import { VERSION_RULES } from "../../data/supplements/index.js";

/** Null for legacy; then each Renegade version with rules of its own */
const VERSIONS = [null, ...VERSION_RULES.keys()];
const INFANTRY = ["RI", "HI", "MI"];
const CAVALRY = ["LC", "HC", "MCa"];

/** @type {[string, import("../../data/types").Fight][]} */
const EFFECTS = [
  ["hatred", { when: "hated", rerollHits: "failed" }],
  ["armour bane", { onSix: { ap: "param" } }],
  ["strike first", { setI: 10 }],
  ["strike last", { setI: 1 }],
  ["elven reflexes", { i: 1 }],
  ["martial prowess", { ws: 1 }],
  ["furious charge", { when: "charging 3", a: "1" }],
  ["frenzy", [{ when: "charging", on: "rider", a: "1" }, { fearless: true }]],
  ["first charge", { when: "charging", disrupts: true }],
  [
    "choppas",
    {
      when: "charging",
      on: "rider",
      with: "mundane weapon",
      ap: 1,
      rerollWounds: "ones",
    },
  ],
  // a unit's own aren't its magic weapons'
  ["poisoned attacks", { with: "mundane weapon", poisoned: true }],
  ["multiple wounds", { multiply: "param" }],
  ["fight in extra rank", { when: "not charging", supports: true }],
  ["magical attacks", { magical: true }],
  ["flaming attacks", { with: "mundane weapon", flaming: true }],
  ["flammable", { flammable: true }],
  ["unbreakable", { holds: "unbreakable" }],
  ["stubborn", { holds: "stubborn" }],
  ["unstable", { unstable: true }],
  ["daemonic instability", { instability: true }],
  ["indomitable", { steadies: "param" }],
  ["fear", { fear: true }],
  ["terror", { fear: true, terror: true }],
  ["immune to psychology", { fearless: true }],
  ["veteran", { rerollFear: true }],
  ["warband", { warband: true }],
  ["shieldwall", { when: "charged", shieldwall: true }],
  ...[
    "regeneration",
    "impact hits",
    "stomp attacks",
    "extra attacks",
    "random attacks",
    "ensorcelled weapons",
    "close order",
    "lance formation",
    "resolute",
    "swiftstride",
    "counter charge",
  ].map((id) => /** @type {[string, "none"]} */ ([id, "none"])),
];

describe("the rules a fight counts", () => {
  it.each(EFFECTS)("%s, in every version", (id, fight) => {
    for (const version of VERSIONS)
      expect(findRule(id, version)?.fight, `${version ?? "legacy"}`).toEqual(
        fight,
      );
  });

  it("the blows that ignore armour, and whose", () => {
    const six = (/** @type {string} */ id) =>
      /** @type {any} */ (findRule(id, null)).fight.onSix;
    expect(six("killing blow").slays).toBe(true);
    expect(six("killing blow").noArmour).toEqual(
      expect.arrayContaining([...INFANTRY, ...CAVALRY]),
    );
    expect(six("monster slayer").slays).toBe(true);
    expect(six("monster slayer").noArmour).toEqual(
      expect.arrayContaining(["MCr", "Be"]),
    );
    expect(six("cleaving blow").slays).toBeUndefined();
    expect(six("cleaving blow").noArmour.sort()).toEqual(
      ["HC", "HI", "LC", "RI", "WB"].sort(),
    );
  });

  it("a version's own rule says so where the legacy one it replaces does", () => {
    const counted = new Set(CORE_RULES.filter((r) => r.fight).map((r) => r.id));
    const silent = [...VERSION_RULES].flatMap(([version, rules]) =>
      [...rules.values()]
        .filter((r) => counted.has(r.id) && !r.fight)
        .map((r) => `${version}: ${r.id}`),
    );
    expect(silent).toEqual([]);
  });
});
