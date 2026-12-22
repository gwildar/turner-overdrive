import { describe, it, expect } from "vitest";
import { parseArmyList } from "../army.js";
import { owbToList } from "../parsers/from-owb.js";
import heralds from "./fixtures/heralds-of-darkness.owb.json";

const list = /** @type {any} */ (heralds);

const army = parseArmyList(list);
/** @param {string} id - the unit's id, before the dot */
const unit = (id) => {
  const u = army.units.find((x) => x.id.split(".")[0] === id);
  if (!u) throw new Error(`no ${id}`);
  return u;
};
/** @param {string} id */
const ruleNames = (id) => unit(id).specialRules.map((r) => r.displayName);

// Old World Builder keeps a choice inside an option group ("Mark of
// Chaos": Mark of Khorne; "Formation": Open Order) as the group's own
// options
describe("an OWB option group's choice", () => {
  it("is one of the unit's options", () => {
    const knights = owbToList(list).units.find((u) =>
      u.id.startsWith("chaos-knights."),
    );
    expect(knights?.options).toContain("Mark of Khorne");
  });

  it("gives the unit its rule (Chaos Knights: Mark of Khorne)", () => {
    expect(ruleNames("chaos-knights")).toContain("Mark of Khorne");
  });

  it("gives the unit its formation (Marauder Horsemen: Open Order)", () => {
    expect(ruleNames("marauder-horsemen")).toContain("Open Order");
  });

  it("a group left at None adds nothing", () => {
    expect(ruleNames("marauder-horsemen")).not.toContain("None");
  });
});
