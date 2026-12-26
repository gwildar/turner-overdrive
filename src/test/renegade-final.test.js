/**
 * The final Dark Elves and Ogre Kingdoms Renegade documents (v1.5.3.2.1),
 * over their drafts: what each changes, as an imported list shows it
 */
import { describe, it, expect, beforeEach } from "vitest";
import { defined, findAll } from "./typed.js";
import { getApp } from "./helpers.js";
import { renderUnitAssignmentScreen } from "../screens/unit-assignment.js";
import { parseArmyList } from "../army.js";
import { saveSupplementVersion, currentGame } from "../state.js";
import {
  getRuleset,
  resolveStats,
  resolveSpecialRules,
  lookupItem,
} from "../parsers/resolve.js";
import { findMount } from "../parsers/mounts.js";
import { findRule } from "../data/special-rules.js";
import { LORES } from "../data/spells.js";
import { COMMAND_BUFFS } from "../data/buffs.js";
import { supplementVersions } from "../data/supplements/index.js";
import { joinBlockers } from "../core/rules/characters.js";
import { defenceOf } from "../combat/rules/combat-data.js";
import { chargeView } from "../movement/views/charge.js";
import { formationsOf } from "../core/rules/formations.js";
import { renderCommandAbilities } from "../steps/views/effects-panels.js";
import { shootingRows } from "../shooting/rules/shooting.js";

const FINAL = "v1.5.3.2.1";
const DRAFT = "v1.5.2.2";

beforeEach(() => localStorage.clear());

/**
 * A list's units, read in a rules version
 * @param {"de-renegade" | "ok-renegade"} composition
 * @param {Record<string, any>[]} units - id, and what the list gives each
 * @param {string} [version]
 */
function read(composition, units, version = FINAL) {
  saveSupplementVersion(composition, version);
  return parseArmyList(
    /** @type {any} */ ({
      name: "Test",
      army: composition === "de-renegade" ? "dark-elves" : "ogre-kingdoms",
      armyComposition: composition,
      core: units.map((u, i) => ({
        name_en: u.id,
        strength: 20,
        ...u,
        id: `${u.id}.${i}`,
      })),
    }),
  );
}
/** @param {Record<string, any>} u @param {string} [version] */
const de = (u, version) => read("de-renegade", [u], version).units[0];
/** @param {Record<string, any>} u @param {string} [version] */
const ok = (u, version) => read("ok-renegade", [u], version).units[0];
/** @param {import("../types").Unit} u */
const ruleNames = (u) => u.specialRules.map((r) => r.displayName);
/** @param {import("../types").Unit} u */
const weaponsOf = (u) => (u.fighters ?? []).flatMap((f) => f.weapons);
/** @param {import("../types").Unit} u @param {string} name */
const weapon = (u, name) =>
  defined(
    weaponsOf(u).find((w) => w.name === name),
    name,
  );
/** @param {string} name */
const ticked = (name) => ({ options: [{ name_en: name, active: true }] });
/** @param {string} name */
const riding = (name) => ({
  mounts: [{ name_en: name, active: true }],
  strength: 1,
});
/** @param {import("../types").Army} army */
const shots = (army) =>
  shootingRows(army, currentGame()).weaponRows.map((r) => r.weapon);

describe("the final versions", () => {
  it.each(["de-renegade", "ok-renegade"])(
    "%s offers v1.5, its draft and its final",
    (c) =>
      expect(supplementVersions(c).map((v) => v.id)).toEqual([
        "v1.5",
        DRAFT,
        FINAL,
      ]),
  );

  it("fall back to the draft for what they leave alone", () => {
    expect(findRule("Dark Runes", `de-renegade ${FINAL}`)?.ward).toBe("4+");
    expect(findRule("Smooth Ride", `ok-renegade ${FINAL}`)).toBeDefined();
  });

  it("leave the draft as it was", () => {
    const names = ruleNames(de({ id: "witch-elves" }, DRAFT));
    expect(names).toContain("Loner");
    expect(names).not.toContain("Khainite");
  });
});

describe("weapons are the army's version's, whoever carries them", () => {
  it("a monster's: the Hydra's maws, the Kharibdyss's maw", () => {
    expect(weapon(de({ id: "war-hydra" }), "Serrated Maws")).toMatchObject({
      rules: ["Armour Bane (2)", "Multiple Wounds (2)"],
      attacksFrom: "wounds",
    });
    expect(weapon(de({ id: "kharibdyss" }), "Cavernous Maw").rules).toContain(
      "Monster Slayer",
    );
    expect(
      weapon(de({ id: "war-hydra" }, DRAFT), "Serrated Maws").rules,
    ).toContain("Armour Bane (1)");
  });

  it.each([
    ["thundertusk-riders", "Great Tusks"],
    ["stonehorn-riders", "Horns of Stone"],
  ])("%s: the beast fights with its own weapon alone", (id, name) => {
    for (const v of [DRAFT, FINAL])
      expect(
        ok({ id }, v)
          .fighters?.find((f) => f.role === "crew")
          ?.weapons.map((w) => w.name),
      ).toEqual([name]);
  });

  it("the draft's Scraplauncher and gaze", () => {
    const catapult = {
      id: "gnoblar-scraplauncher",
      equipment: [{ name_en: "Scraplauncher catapult", active: true }],
    };
    expect(
      shots(read("ok-renegade", [catapult], DRAFT)).find((w) =>
        /catapult/i.test(w.name),
      )?.rules,
    ).toContain("Deluge of Sharp Instruments");
    const medusa = { id: "bloodwrack-medusa" };
    expect(shots(read("de-renegade", [medusa], DRAFT))[0].rules).toContain(
      "Multiple Shots (D3)",
    );
  });

  it("a weapon's other profile: a Leadbelcher gun's scatter shot", () => {
    const gun = {
      id: "leadbelchers",
      equipment: [{ name_en: "Leadbelcher guns", active: true }],
    };
    const scatter = (/** @type {string} */ v) =>
      shots(read("ok-renegade", [gun], v)).find((w) => /scatter/i.test(w.name));
    expect(scatter(FINAL)).toMatchObject({
      range: '18"',
      s: "4",
      ap: "-1",
      rules: ["Armour Bane (1)", "Multiple Shots (D3)"],
    });
    expect(scatter(DRAFT)).toMatchObject({ s: "4", ap: "-1" });
    expect(scatter("v1.5")).toMatchObject({ s: "3" });
  });

  it("the Ironblaster's scatter shot is grapeshot", () => {
    const blaster = {
      id: "ironblaster",
      equipment: [{ name_en: "Cannon of the Sky-titans", active: true }],
    };
    const rows = shots(read("ok-renegade", [blaster]));
    expect(rows.find((w) => /scatter/i.test(w.name))).toMatchObject({
      range: '12"',
      rules: ["Cumbersome", "Needs More Nails"],
    });
  });

  it("the Bloodwrack Stare is shot, and used in combat beside the halberd", () => {
    for (const id of ["bloodwrack-medusa", "bloodwrack-shrine"]) {
      const unit = de({ id });
      expect(weapon(unit, "Bloodwrack Stare").bonusAttacks).toBe("D3");
      expect(weapon(unit, "Halberd")).toBeDefined();
    }
    const list = {
      id: "bloodwrack-medusa",
      equipment: [{ name_en: "Petrifying gaze", active: true }],
    };
    expect(shots(read("de-renegade", [list]))).toMatchObject([
      { name: "Bloodwrack Stare", range: '18"' },
    ]);
  });
});

describe("Dark Elves final: units", () => {
  it.each([
    ["dark-elf-dreadlord", ["Hatred (all enemies)"], ["Murderous"]],
    ["high-beastmaster", ["Hatred (all enemies)"], ["Murderous"]],
    ["sorceress", [], ["Murderous"]],
    ["death-hag", ["Khainite"], ["Loner"]],
    ["khainite-assassin", ["Feint", "Khainite", "Scouts", "Ambushers"], []],
    ["black-guard-of-naggarond", ["Drilled"], []],
    ["har-ganeth-executioners", ["Furious Charge", "Khainite"], []],
    [
      "witch-elves",
      ["Elven Reflexes", "Furious Charge", "Khainite", "Martial Prowess"],
      ["Loner", "Strike First"],
    ],
    [
      "sisters-of-slaughter",
      ["Elven Reflexes", "First Charge", "Martial Prowess"],
      ["Murderous", "Strike First"],
    ],
    [
      "bloodwrack-medusa",
      ["Furious Charge", "Hatred (all enemies)"],
      ["Murderous", "Stony Stare"],
    ],
    [
      "bloodwrack-shrine",
      ["Aura of Agony"],
      ["Will of the Gods", "Stony Stare", "Murderous"],
    ],
    ["war-hydra", ["Regeneration (4+)"], ["Regeneration (5+)"]],
  ])("%s", (id, has, hasNot) => {
    const names = ruleNames(de({ id }));
    expect(names).toEqual(expect.arrayContaining(has));
    for (const n of hasNot) expect(names).not.toContain(n);
  });

  it("only the Shrine's Medusa hates all enemies", () => {
    const hatred = de({ id: "bloodwrack-shrine" }).specialRules.find((r) =>
      /^hatred/i.test(r.displayName),
    );
    expect(hatred?.profiles).toEqual(["Bloodwrack Medusa"]);
  });

  it("saves and characteristics", () => {
    expect(de({ id: "war-hydra" }).armourSave).toBe("5+");
    expect(de({ id: "cold-one-chariot" }).armourSave).toBe("3+");
    expect(de({ id: "kharibdyss" }).stats[0].T).toBe("6");
    expect(de({ id: "black-ark-corsairs" }).stats[1].BS).toBe("5");
    const sisters = de({ id: "sisters-of-slaughter" });
    expect(sisters.stats.map((s) => [s.Name, s.S])).toEqual([
      ["Sister of Slaughter", "4"],
      ["Handmaiden of Shards", "4"],
    ]);
    // the lash & buckler counts as a shield
    expect(sisters.armourSave).toBe("6+");
    expect(sisters.ward).toMatch(/^6\+/);
  });

  it("a Manticore gives +2 Toughness, in the draft and v1.5 too", () => {
    for (const v of ["v1.5", DRAFT, FINAL])
      expect(findMount("Manticore", getRuleset("de-renegade", v))?.tBonus).toBe(
        2,
      );
  });

  it("Corsairs who take Skirmishers lose Open Order", () => {
    const plain = de({ id: "black-ark-corsairs" });
    expect(ruleNames(plain)).toContain("Open Order");
    const skirmishers = de({
      id: "black-ark-corsairs",
      ...ticked("Skirmishers"),
    });
    expect(ruleNames(skirmishers)).toContain("Skirmishers");
    expect(ruleNames(skirmishers)).not.toContain("Open Order");
  });

  it("a Cauldron of Blood can be a unit of its own", () => {
    const cauldron = de({ id: "cauldron-of-blood", strength: 1 });
    expect(cauldron.stats[0]).toMatchObject({ T: "5", W: "5" });
    expect(cauldron.armourSave).toBe("4+");
    expect(cauldron.ward).toBe("5+");
    const crew = cauldron.fighters?.map((f) => f.name) ?? [];
    expect(crew).toContain("Witch Elf Crew (x2)");
  });
});

describe("Dark Elves final: joining", () => {
  const units = () => {
    const [hag, onCauldron, dreadlord, witches, warriors, riders, corsairs] =
      read("de-renegade", [
        { id: "death-hag", strength: 1 },
        { id: "death-hag", ...riding("Cauldron of Blood") },
        { id: "dark-elf-dreadlord", strength: 1 },
        { id: "witch-elves" },
        { id: "dark-elf-warriors", strength: 5 },
        { id: "dark-riders" },
        { id: "black-ark-corsairs" },
      ]).units;
    return { hag, onCauldron, dreadlord, witches, warriors, riders, corsairs };
  };

  it("only a Khainite character joins a Khainite unit; she may join others", () => {
    const { hag, dreadlord, witches, warriors } = units();
    expect(joinBlockers(dreadlord, witches)).toEqual(["Khainite"]);
    expect(joinBlockers(hag, witches)).toEqual([]);
    expect(joinBlockers(hag, warriors)).toEqual([]);
  });

  it.each([
    [
      FINAL,
      "witch-elves",
      ["Khainite: only characters with this rule may join"],
    ],
    [FINAL, "dark-elf-warriors", []],
    [DRAFT, "witch-elves", ["Loner: only characters with this rule may join"]],
  ])("%s: the Formations page says who may join %s", (v, id, says) => {
    const army = read("de-renegade", [{ id: "dark-elf-dreadlord" }, { id }], v);
    army.units[0].category = "characters";
    renderUnitAssignmentScreen(army);
    expect(
      findAll(getApp(), "[data-join-limit]").map((el) => el.textContent),
    ).toEqual(says);
  });

  it("a Cauldron joins any Close Order infantry, however few", () => {
    const { onCauldron, witches, warriors, riders, corsairs } = units();
    expect(joinBlockers(onCauldron, witches)).toEqual([]);
    expect(joinBlockers(onCauldron, warriors)).toEqual([]);
    expect(joinBlockers(onCauldron, riders)).not.toEqual([]);
    expect(joinBlockers(onCauldron, corsairs)).not.toEqual([]);
  });

  it.each([
    [FINAL, "witch-elves", "6+"],
    [FINAL, "dark-elf-warriors", null], // not Khainite
    [DRAFT, "witch-elves", "6+"],
    ["v1.5", "witch-elves", null],
  ])("%s: %s with a Cauldron of Blood have a Ward of %s", (v, id, ward) => {
    const army = read(
      "de-renegade",
      [{ id: "death-hag", ...riding("Cauldron of Blood") }, { id }],
      v,
    );
    const [hag, unit] = army.units;
    const game = currentGame();
    expect(defenceOf(unit, [hag], army, game).ward).toBe(ward);
    expect(defenceOf(unit, [], army, game).ward).toBeNull();
    // the altar's own 5+ covers its rider
    expect(hag.ward).toBe(v === "v1.5" ? null : "5+");
  });

  it("legacy: a Cauldron of Blood gives no Ward", () => {
    const army = parseArmyList(
      /** @type {any} */ ({
        name: "Test",
        army: "dark-elves",
        core: [
          { id: "death-hag.1", name_en: "Hag", ...riding("Cauldron of Blood") },
          { id: "witch-elves.1", name_en: "Witch Elves", strength: 20 },
        ],
      }),
    );
    const [hag, unit] = army.units;
    expect(hag.ward).toBeNull();
    expect(defenceOf(unit, [hag], army, currentGame()).ward).toBeNull();
  });

  it("the draft's still needs Unit Strength 10", () => {
    const [hag, witches] = read(
      "de-renegade",
      [
        { id: "death-hag", ...riding("Cauldron of Blood {renegade}") },
        { id: "witch-elves", strength: 9 },
      ],
      DRAFT,
    ).units;
    expect(joinBlockers(hag, witches)).toEqual(["Unit Strength under 10"]);
  });
});

describe("Ogre Kingdoms final: units", () => {
  it.each(["tyrant", "bruiser", "slaughtermaster", "butcher", "firebelly"])(
    "%s has Ogre Club and Ravenous Hunger",
    (id) =>
      expect(ruleNames(ok({ id, strength: 1 }))).toEqual(
        expect.arrayContaining(["Ogre Club", "Ravenous Hunger"]),
      ),
  );

  it.each([
    ["maneaters", ["Ravenous Hunger"], []],
    ["yhetees", ["Furious Charge"], ["Flammable", "Armoured Hide (1)"]],
    ["thundertusk-riders", ["Thunderous Charge"], ["Strike Last"]],
    ["gorger", [], ["Armoured Hide (2)"]],
  ])("%s", (id, has, hasNot) => {
    const names = ruleNames(ok({ id }));
    expect(names).toEqual(expect.arrayContaining(has));
    for (const n of hasNot) expect(names).not.toContain(n);
  });

  it("saves", () => {
    expect(ok({ id: "yhetees" }).armourSave).toBe("6+");
    expect(ok({ id: "gorger" }).armourSave).toBe("5+");
  });

  it("Leadbelchers may take Close Order for Open Order", () => {
    expect(formationsOf(ok({ id: "leadbelchers" }))).toEqual(["open-order"]);
    expect(
      formationsOf(ok({ id: "leadbelchers", ...ticked("Close Order") })),
    ).toEqual(["close-order"]);
  });

  it.each([DRAFT, FINAL])(
    "%s: a Tyrant on a Stonehorn has its Impact Hits, not his own",
    (version) => {
      const onFoot = ok({ id: "tyrant", strength: 1 }, version);
      expect(onFoot.impactHits).toBe("2");
      expect(ruleNames(onFoot)).toContain("Bull Charge");
      const mounted = ok({ id: "tyrant", ...riding("Stonehorn") }, version);
      expect(mounted.impactHits).toBe("D6+1");
      for (const lost of [
        "Bull Charge",
        "Impact Hits (2)",
        "Ogre Kingdoms Charge",
        "Ravenous Hunger",
      ])
        expect(ruleNames(mounted)).not.toContain(lost);
      // a howdah: the better Toughness, both's Wounds
      expect(mounted.mount).toMatchObject({ kind: "howdah", t: 6, w: 5 });
    },
  );

  it("a Hunter keeps Vanguard when mounted in the draft only", () => {
    const hunter = { id: "hunter", ...riding("Thundertusk") };
    expect(ruleNames(ok(hunter, DRAFT))).toContain("Vanguard");
    expect(ruleNames(ok(hunter))).not.toContain("Vanguard");
  });

  it("the Thundertusk's Sphere is shot, from a rider's too", () => {
    const names = (/** @type {any} */ u) =>
      shots(read("ok-renegade", [u])).map((w) => w.name);
    expect(names({ id: "tyrant", ...riding("Thundertusk") })).toContain(
      "Sphere of Frost-wreathed Ice",
    );
  });
});

describe("the finals' rules, spells and items", () => {
  const rule = (/** @type {string} */ name, comp = "de-renegade") =>
    defined(findRule(name, `${comp} ${FINAL}`), name);

  it.each([
    ["ok-renegade", { id: "butcher", ...ticked("Butcher's Cauldron") }],
    ["de-renegade", { id: "death-hag", ...riding("Cauldron of Blood") }],
  ])(
    "%s: one Command control for each ability, on foot or mounted",
    (comp, u) => {
      const army = read(/** @type {any} */ (comp), [u]);
      const panel = document.createElement("div");
      panel.innerHTML = renderCommandAbilities(army);
      expect(
        panel.querySelectorAll("[data-effect-choice], [data-effect-toggle]"),
      ).toHaveLength(1);
      expect(panel.querySelectorAll("select option")).toHaveLength(4);
    },
  );

  it("Command abilities offer their choices", () => {
    const choices = (/** @type {{ id: string }} */ r) =>
      (COMMAND_BUFFS[r.id]?.choices ?? []).map(([name]) => name);
    expect(choices(rule("Blessings of Khaine"))).toHaveLength(3);
    expect(choices(rule("Butcher's Cauldron", "ok-renegade"))).toEqual([
      "Hatred (all enemies)",
      "Regeneration (5+)",
      "Stubborn",
    ]);
  });

  it.each(["de-renegade", "ok-renegade"])(
    "%s: a unit gets the final's rule by its name, not another version's",
    (comp) => {
      const ruleset = getRuleset(comp, FINAL);
      const rules = supplementVersions(comp)[2].layers[0].specialRules ?? [];
      expect(rules.length).toBeGreaterThan(0);
      for (const r of rules)
        expect(
          resolveSpecialRules(r.displayName, ruleset)[0].id,
          r.displayName,
        ).toBe(r.id);
    },
  );

  it("a Hydra's heads grow back on a 6", () =>
    expect(rule("If One Head is Severed").description).toContain("6+"));

  it("each list knows its version's lore", () => {
    const lore = (/** @type {any} */ comp, /** @type {string} */ key) =>
      LORES[getRuleset(comp, FINAL).loreRemaps[key]];
    const naggaroth = lore("de-renegade", "naggaroth");
    expect(naggaroth.spells.map((s) => s.name)).toEqual([
      "Cursing Word",
      "Black Horror",
    ]);
    expect(naggaroth.spells[0].range).toBe('18"');
    expect(
      lore("ok-renegade", "great-maw").spells.find(
        (s) => s.name === "Trollguts",
      )?.lasts,
    ).toBe("dispelled");
  });

  it.each([
    ["de-renegade", "Sword of Ruin", { s: "S+1" }],
    ["de-renegade", "Whip of Agony", { s: "S+1", ap: "-1" }],
    ["ok-renegade", "Thundermace", { s: "S+2", ap: "-2" }],
    ["ok-renegade", "Bloodcleaver", { s: "S+1", ap: "-1" }],
    ["ok-renegade", "Longstrider", { points: 20 }],
  ])("%s: %s", (comp, name, profile) =>
    expect(lookupItem(name, getRuleset(comp, FINAL))).toMatchObject(profile),
  );

  it.each([
    ["de-renegade", "Whip of Agony", { s: "S+1", ap: "-1" }],
    ["ok-renegade", "Thundermace", { s: "S+2", ap: "-2" }],
  ])("the draft's profile too: %s, %s", (comp, name, profile) =>
    expect(lookupItem(name, getRuleset(comp, DRAFT))).toMatchObject(profile),
  );

  it("every unit they change has profiles", () => {
    for (const comp of ["de-renegade", "ok-renegade"])
      for (const key of Object.keys(
        supplementVersions(comp)[2].layers[0].units ?? {},
      ))
        expect(
          resolveStats(key, null, getRuleset(comp, FINAL)).length,
          key,
        ).toBeGreaterThan(0);
  });
});

describe("Declare Charges: a 90° vision arc", () => {
  /** @param {import("../types").Army} army */
  const lines = (army) =>
    (chargeView(army)?.rows ?? []).flatMap((r) =>
      (r.lines ?? []).map((l) => l.text),
    );
  /** @param {string} army @param {Record<string, any>} unit */
  const legacy = (army, unit) =>
    parseArmyList(
      /** @type {any} */ ({
        name: "Test",
        army,
        core: [{ name_en: unit.id, strength: 3, ...unit, id: `${unit.id}.1` }],
      }),
    );

  it.each([
    ["kingdom-of-bretonnia", { id: "baron", ...riding("Barded Pegasus") }],
    ["kingdom-of-bretonnia", { id: "pegasus-knights" }],
    ["empire-of-man", { id: "captain-of-the-empire", ...riding("Pegasus") }],
  ])("%s: %o", (army, unit) =>
    expect(lines(legacy(army, unit))).toContain("90° vision arc"),
  );

  it("the final's Dark Pegasus, not the draft's or a character on foot", () => {
    const master = { id: "dark-elf-master", ...riding("Dark Pegasus") };
    expect(lines(read("de-renegade", [master]))).toContain("90° vision arc");
    expect(lines(read("de-renegade", [master], DRAFT))).not.toContain(
      "90° vision arc",
    );
    expect(
      lines(read("de-renegade", [{ id: "dark-elf-master", strength: 1 }])),
    ).not.toContain("90° vision arc");
  });
});
