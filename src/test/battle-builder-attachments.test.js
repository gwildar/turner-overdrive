/**
 * A Battle Builder attachment that is a unit of its own in the data (a
 * Skaven Weapon Team, a Nasty Skulker) is a detachment, as Old World
 * Builder gives it: its kit and rules are its own, not its host's.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { bbToList } from "../parsers/from-battle-builder.js";
import { parseArmyList } from "../army.js";
import catalog from "../data/battle-builder-catalog.json";

const json = JSON.parse(
  fs.readFileSync("src/test/fixtures/skaven.bb.json", "utf8"),
);
const list = bbToList(json, catalog);
const clanrats = parseArmyList(list).units.find((u) =>
  u.id.startsWith("clanrats"),
);
const names = (/** @type {{ displayName: string }[]} */ rules) =>
  rules.map((r) => r.displayName);

describe("a Battle Builder Weapon Team", () => {
  it("is the Clanrats' detachment, with its Ratling Gun", () => {
    const team = list.units.find((u) => u.id.startsWith("clanrats"))
      ?.detachments[0];
    expect(team?.name).toBe("Weapon Team");
    expect(team?.equipment.join(", ")).toContain("Ratling Gun");
  });

  it("has its rules; the Clanrats don't", () => {
    expect(names(clanrats?.detachments[0]?.specialRules ?? [])).toContain(
      "Loner",
    );
    const own = names(clanrats?.specialRules ?? []);
    expect(own).not.toContain("Loner");
    expect(own).not.toContain("Targeting Weapon Teams");
  });
});
