/**
 * Rules some of a unit's profiles have, not all: the Skaven draft's Master
 * Moulder has Verminous Valour, his Giant Rats don't. The rule is the
 * data's (its description and phases), and says which profiles have it.
 */
import { describe, it, expect, afterEach } from "vitest";
import { parseArmyList } from "../army.js";
import { saveSupplementVersion } from "../state.js";
import ratsList from "./fixtures/sk-renegade.owb.json";
import deList from "./fixtures/de-renegade.owb.json";

afterEach(() => localStorage.clear());

/** @param {string} id */
function unitOf(id) {
  saveSupplementVersion("sk-renegade", "v1.5.2.2");
  return parseArmyList(structuredClone(ratsList)).units.find((u) =>
    u.id.startsWith(id),
  );
}

/** @param {any} unit @param {string} name */
const rule = (unit, name) =>
  unit?.specialRules.filter((/** @type {any} */ r) =>
    r.displayName.toLowerCase().startsWith(name.toLowerCase()),
  );

describe("rules some of a unit's profiles have", () => {
  it("Giant Rats: Verminous Valour is the rule, the Master Moulder's only", () => {
    const valour = rule(unitOf("giant-rats"), "Verminous Valour");
    expect(valour).toHaveLength(1);
    expect(valour?.[0].id).toBeTruthy();
    expect(valour?.[0].displayName).toBe("Verminous Valour");
    expect(valour?.[0].profiles).toEqual(["Master Moulder"]);
  });

  it("Giant Rats: Leader of the Pack is the Packmaster's and Master Moulder's", () => {
    const leader = rule(unitOf("giant-rats"), "Leader of the Pack");
    expect(leader?.[0].profiles).toEqual(["Packmaster", "Master Moulder"]);
  });

  it("a rule all its profiles have names none", () => {
    expect(rule(unitOf("giant-rats"), "Horde")?.[0].profiles).toBeUndefined();
  });

  it("Cold One Knights: Close Order is the whole unit's, Cold Ones too", () => {
    saveSupplementVersion("de-renegade", "v1.5.2.2");
    const knights = parseArmyList(structuredClone(deList)).units.find((u) =>
      u.id.startsWith("cold-one-knights"),
    );
    expect(rule(knights, "Close Order")?.[0].profiles).toBeUndefined();
  });
});
