import { testArmy, partial, defined, findAll } from "./typed.js";
import { describe, it, expect } from "vitest";
import { renderShootingContext } from "../shooting/views/shooting.js";
import { shootingRows, resolveStrength } from "../shooting/rules/shooting.js";
import { RANGED_WEAPONS } from "../data/weapons.js";
import { renderGameScreen } from "../screens/game.js";
import { savePhaseIndex, saveCharacterAssignments } from "../state.js";
import { getAllSubPhases } from "../phases.js";
import { canShoot } from "../utils/rules.js";
import { isCharacter } from "../core/rules/characters.js";
import { getApp, loadArmy, startGame } from "./helpers.js";
import { currentGame } from "../state.js";

function armyWith(weaponKey, S = "3") {
  return testArmy({
    units: [
      {
        id: "u1",
        name: "Test Unit",
        category: "core",
        strength: 1,
        stats: [{ Name: "Test", M: "4", BS: "3", S, T: "3", Ld: "7" }],
        shootingWeapons: [RANGED_WEAPONS[weaponKey]],
        specialRules: [],
        magicItems: [],
      },
    ],
  });
}

describe("shooting rules", () => {
  it("decides a weapon's Strength as data, before any drawing (Throwing Axe on S3 is S4)", () => {
    const { weaponRows } = shootingRows(
      armyWith("throwing axe", "3"),
      currentGame(),
    );
    expect(
      weaponRows.map((r) => resolveStrength(String(r.weapon.s), r.unitS)),
    ).toEqual(["4"]);
  });
});

describe("shooting context strength", () => {
  it("adds an S+1 modifier to the model's Strength (Throwing Axe on S3 is S4)", () => {
    const html = renderShootingContext(armyWith("throwing axe", "3"));
    expect(html).toContain("S4");
    expect(html).not.toContain("S3+1");
  });

  it("uses the model's Strength for an 'S' weapon", () => {
    /** @type {import("../types").ResolvedShootingWeapon} */
    const weapon = partial({
      name: "Test Sling",
      range: '18"',
      s: "S",
      ap: "—",
    });
    const army = armyWith("throwing axe", "4");
    army.units[0].shootingWeapons = [weapon];
    expect(renderShootingContext(army)).toContain("S4");
  });

  it("shows a fixed Strength as-is", () => {
    /** @type {import("../types").ResolvedShootingWeapon} */
    const fixed = partial({ name: "Test Bow", range: '24"', s: "3", ap: "—" });
    const army = armyWith("throwing axe", "5");
    army.units[0].shootingWeapons = [fixed];
    const html = renderShootingContext(army);
    expect(html).toContain("S3");
    expect(html).not.toContain("S5");
  });
});

describe("a character who has joined a unit shoots with it", () => {
  /** @param {Record<string, string>} joins - character id → unit id */
  function joinedArmy(joins = {}) {
    saveCharacterAssignments(joins);
    return testArmy({
      units: [
        {
          id: "spears",
          name: "Spearmen",
          category: "core",
          strength: 10,
          stats: [
            { Name: "Spearman", M: "5", BS: "3", S: "3", T: "3", Ld: "8" },
          ],
          shootingWeapons: [],
          specialRules: [],
          magicItems: [],
        },
        {
          id: "archers",
          name: "Archers",
          category: "core",
          strength: 10,
          stats: [{ Name: "Archer", M: "5", BS: "4", S: "3", T: "3", Ld: "8" }],
          shootingWeapons: [RANGED_WEAPONS["longbow"]],
          specialRules: [],
          magicItems: [],
        },
        {
          id: "lord",
          name: "Glade Lord",
          category: "characters",
          strength: 1,
          stats: [
            { Name: "Glade Lord", M: "5", BS: "7", S: "4", T: "3", Ld: "10" },
          ],
          shootingWeapons: [RANGED_WEAPONS["longbow"]],
          specialRules: [],
          magicItems: [],
        },
      ],
    });
  }

  /** @param {string} html @returns {[string, string][]} each card's title and text */
  function cards(html) {
    const root = document.createElement("div");
    root.innerHTML = html;
    // a row: its head band ([data-row]) and the bands after it (a joined
    // character's strip on its unit's)
    /** @type {[string, string][]} */
    const out = [];
    for (const el of findAll(
      root,
      "[data-card] > :not([data-joined]), [data-joined] > :not([data-card])",
    )) {
      const name = el.querySelector("[data-row-name]");
      if (el.hasAttribute("data-row") && name)
        out.push([(name.textContent ?? "").trim(), ""]);
      const last = out.at(-1);
      if (last) last[1] += ` ${el.textContent}`.replace(/\s+/g, " ");
    }
    return out;
  }

  /** @param {[string, string][]} m @param {string} name */
  const cardOf = (m, name) => m.find(([t]) => t.startsWith(name))?.[1];

  it("a character on their own has their own card", () => {
    const m = cards(renderShootingContext(joinedArmy()));
    expect(cardOf(m, "Glade Lord")).toContain("BS7");
  });

  it("joined to a unit that shoots: on that unit's card, named, at their own BS", () => {
    const m = cards(renderShootingContext(joinedArmy({ lord: "archers" })));
    expect(cardOf(m, "Glade Lord")).toBeUndefined();
    const card = defined(cardOf(m, "Archers"));
    expect(card).toContain("BS4");
    expect(card).toContain("(Glade Lord)");
    expect(card).toContain("BS7");
  });

  it("joined to a unit that doesn't shoot: the unit gets a card with their weapon", () => {
    const m = cards(renderShootingContext(joinedArmy({ lord: "spears" })));
    expect(cardOf(m, "Glade Lord")).toBeUndefined();
    const card = defined(cardOf(m, "Spearmen"));
    expect(card).toContain("(Glade Lord)");
    expect(card).toContain("BS7");
  });

  it("Stand & Shoot too", () => {
    const m = cards(
      renderShootingContext(joinedArmy({ lord: "spears" }), {
        chargeReaction: true,
      }),
    );
    expect(cardOf(m, "Glade Lord")).toBeUndefined();
    expect(cardOf(m, "Spearmen")).toContain("(Glade Lord)");
  });

  it("its twin unit, without the character, keeps a card of its own", () => {
    const army = joinedArmy({ lord: "archers" });
    army.units.push({ ...army.units[1], id: "archers2" });
    const m = cards(renderShootingContext(army));
    const archers = m.filter(([t]) => t.startsWith("Archers"));
    expect(archers).toHaveLength(2);
    expect(archers.filter(([, t]) => t.includes("(Glade Lord)"))).toHaveLength(
      1,
    );
  });

  it("the Shoot step has no Units panel for a joined character's rules and items", () => {
    localStorage.clear();
    const army = loadArmy("dark-elves");
    const shooters = new Set(army.units.filter(canShoot).map((u) => u.id));
    const host = defined(
      army.units.find(
        (u) => u.name === "Cold One Knight" && !shooters.has(u.id),
      ),
    );
    saveCharacterAssignments(
      Object.fromEntries(
        army.units
          .filter((u) => isCharacter(u) && shooters.has(u.id))
          .map((c) => [c.id, host.id]),
      ),
    );
    startGame(army);
    savePhaseIndex(
      getAllSubPhases().findIndex((s) => s.subPhase.id === "shoot"),
    );
    renderGameScreen(army);
    const titles = findAll(getApp(), "main h3").map((h) => h.textContent);
    expect(titles).not.toContain("Units");
    const shooting = defined(
      findAll(getApp(), "main h3").find(
        (h) => h.textContent === "Shooting Units",
      ),
    ).parentElement;
    expect(defined(shooting).textContent).toContain("Sword of Sorrow");
  });
});

describe("your Shoot step leaves nothing for the Units panel", () => {
  const ARMIES = [
    "dark-elves",
    "lizardmen",
    "bretonnia",
    "bretonnian-exiles",
    "vampire-counts",
    "ogre-kingdoms",
    "forest-goblins",
    "mc-skeleton-horde",
    "wood-elves",
    "trolls",
    "grand-cathay",
    "alienor-de-parravon",
    "santas-jolly-elves",
    "de-renegade-draft",
    "tsn-june",
  ];
  const shoot = getAllSubPhases().findIndex((s) => s.subPhase.id === "shoot");

  /** @param {string} fx @param {boolean} join */
  function unitsPanel(fx, join) {
    localStorage.clear();
    const army = loadArmy(fx);
    const shooters = new Set(army.units.filter(canShoot).map((u) => u.id));
    const host = army.units.find((u) => !isCharacter(u) && !shooters.has(u.id));
    saveCharacterAssignments(
      join && host
        ? Object.fromEntries(
            army.units
              .filter((u) => isCharacter(u) && shooters.has(u.id))
              .map((c) => [c.id, host.id]),
          )
        : {},
    );
    startGame(army);
    savePhaseIndex(shoot);
    renderGameScreen(army);
    const h = findAll(getApp(), "main h3").find(
      (x) => x.textContent === "Units",
    );
    return h?.parentElement?.textContent?.replace(/\s+/g, " ").trim() ?? null;
  }

  it.each(ARMIES)("%s: everything is in the Shooting or Magic panel", (fx) => {
    expect(unitsPanel(fx, false)).toBeNull();
    // and with its shooting characters joined to a unit that doesn't shoot
    expect(unitsPanel(fx, true)).toBeNull();
  });

  it("a Master Necromancer on a Mortis Engine shoots its Wailing Dirge", () => {
    localStorage.clear();
    const army = loadArmy("vampire-counts");
    const necro = defined(
      army.units.find((u) => u.mount?.name === "Mortis Engine"),
    );
    expect(necro.shootingWeapons?.map((w) => [w.name, w.crewName])).toEqual([
      ["Wailing Dirge", "Mortis Engine"],
    ]);
  });
});
