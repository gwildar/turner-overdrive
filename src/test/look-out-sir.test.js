import { defined } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { loadArmy } from "./helpers.js";
import { lookOutSir } from "../combat/rules/look-out-sir.js";
import { buildDefensiveStatsEntries } from "../combat/rules/your-units-data.js";
import {
  lookOutSirBadge,
  renderDefensiveStatsContext,
} from "../combat/views/your-units.js";
import { saveCharacterAssignments, saveCasualties } from "../state.js";
import { currentGame } from "../state.js";

/** @returns {any} */
const model = (troopType, rules = [], extra = {}) => ({
  stats: [{ troopType }],
  specialRules: rules.map((id) => ({ id, displayName: id })),
  ...extra,
});

describe("lookOutSir", () => {
  const hero = model(["RI", "Ch"]);
  const infantry = model(["RI"]);

  it("works with 5 or more rank and file of the character's troop type", () => {
    expect(lookOutSir(hero, infantry, 5)).toEqual({
      can: true,
      need: 5,
      reason: null,
      reroll: null,
    });
  });

  it("not with fewer than 5 rank and file left", () => {
    const los = lookOutSir(hero, infantry, 4);
    expect(los.can).toBe(false);
    expect(los.reason).toBe("4 rank and file left, needs 5");
  });

  it("not in a unit of another troop type", () => {
    expect(lookOutSir(hero, model(["HC"]), 10).can).toBe(false);
    // on a monster, even in an infantry unit
    const onDragon = model(["RI", "Ch"], [], {
      mount: { name: "Dragon", troopType: "Be" },
    });
    expect(lookOutSir(onDragon, infantry, 20).reason).toBe(
      "Not the unit's troop type",
    );
  });

  it("a mounted character with cavalry", () => {
    const mounted = model(["RI", "Ch"], [], {
      mount: { name: "Horse", troopType: "HC" },
    });
    expect(lookOutSir(mounted, model(["HC"]), 5).can).toBe(true);
  });

  it("Protect Da Boss: 2 rank and file are enough", () => {
    const boyz = model(["RI"], ["protect da boss"]);
    expect(lookOutSir(hero, boyz, 2)).toMatchObject({ can: true, need: 2 });
    expect(lookOutSir(hero, boyz, 1).can).toBe(false);
  });

  it("Look-out Gnoblar: 2 rank and file, a re-roll with 5", () => {
    const ogre = model(["MI", "Ch"]);
    const bulls = model(["MI"], ["look-out gnoblar"]);
    expect(lookOutSir(ogre, bulls, 3)).toMatchObject({
      can: true,
      need: 2,
      reroll: null,
    });
    expect(lookOutSir(ogre, bulls, 5).reroll).toBe("always");
    // the character's own Gnoblar works too
    const withGnoblar = model(["MI", "Ch"], ["look-out gnoblar"]);
    expect(lookOutSir(withGnoblar, model(["MI"]), 2).can).toBe(true);
  });

  it("Champions of Chrace: a re-roll once per turn", () => {
    const lionGuard = model(["RI"], ["champions of chrace"]);
    expect(lookOutSir(hero, lionGuard, 5).reroll).toBe("once-per-turn");
    expect(lookOutSir(hero, lionGuard, 4).can).toBe(false);
  });
});

describe("Look Out, Sir! on the Your Units panel", () => {
  let army, tyrant, ironguts;
  beforeEach(() => {
    army = loadArmy("ogre-kingdoms");
    tyrant = army.units.find((u) => u.name === "Tyrant");
    ironguts = army.units.find((u) => u.name === "Irongut");
    saveCharacterAssignments({ [defined(tyrant).id]: defined(ironguts).id });
  });

  const tyrantRow = () =>
    defined(
      buildDefensiveStatsEntries(army, currentGame()).find(
        (r) => r.id === ironguts.id,
      ),
    ).chars?.find((c) => c.id === tyrant.id);

  it("counts the unit's models left (champion included)", () => {
    expect(ironguts.strength).toBe(10);
    expect(defined(defined(tyrantRow()).lookOutSir).can).toBe(true);
    saveCasualties(ironguts.id, 5);
    expect(defined(defined(tyrantRow()).lookOutSir).can).toBe(true);
    saveCasualties(ironguts.id, 6);
    expect(defined(tyrantRow()).lookOutSir).toMatchObject({
      can: false,
      reason: "4 rank and file left, needs 5",
    });
  });

  it("none once the unit is destroyed: the character is on its own", () => {
    saveCasualties(ironguts.id, 10);
    const rows = buildDefensiveStatsEntries(army, currentGame());
    expect(rows.find((r) => r.id === tyrant.id)).toBeDefined();
    expect(rows.flatMap((r) => r.chars).some((c) => c.lookOutSir)).toBe(false);
  });

  it("shows on the character's line", () => {
    const html = renderDefensiveStatsContext(army);
    expect(html).toContain('data-look-out-sir="yes"');
    saveCasualties(ironguts.id, 6);
    expect(renderDefensiveStatsContext(army)).toContain(
      'data-look-out-sir="no"',
    );
  });
});

describe("lookOutSirBadge", () => {
  it("2+, with a re-roll", () => {
    const html = lookOutSirBadge({
      can: true,
      need: 5,
      reason: null,
      reroll: "once-per-turn",
    });
    expect(html).toContain("LOS:2+");
    expect(html).toContain("once per turn");
  });

  it("greyed out with the reason", () => {
    const html = lookOutSirBadge({
      can: false,
      need: 5,
      reason: "3 rank and file left, needs 5",
      reroll: null,
    });
    expect(html).toContain("line-through");
    expect(html).toContain("3 rank and file left, needs 5");
  });

  it("nothing without one", () => {
    expect(lookOutSirBadge(null)).toBe("");
  });
});
