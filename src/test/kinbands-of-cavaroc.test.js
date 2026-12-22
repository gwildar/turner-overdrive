// Kinbands of Cavaroc (River of Bones): +1 Movement for the unit and its
// mounts. A rule's statModsOnMounts lets its statMods reach mount lines.
import { describe, it, expect } from "vitest";
import { defined } from "./typed.js";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import catalog from "../data/battle-builder-catalog.json";

/** @param {string} unit @param {boolean} kinband */
function statsOf(unit, kinband) {
  const army = parseArmyList(
    bbToList(
      {
        factionId: "tow/wood-elf-realms",
        forceTemplateId: "tow/wood-elf-realms/grand-army",
        units: [
          {
            unitEntryId: `tow/wood-elf-realms/${unit}`,
            quantity: 5,
            selectedOptions: kinband
              ? [
                  {
                    groupId: `${unit}-kinband`,
                    optionId: "kinbands-of-cavaroc",
                  },
                ]
              : [],
          },
        ],
      },
      catalog,
    ),
  );
  const u = defined(army.units[0]);
  return Object.fromEntries(u.stats.map((s) => [s.Name, s.M]));
}

describe("Kinbands of Cavaroc", () => {
  it.each(["glade-riders", "glade-guard"])(
    "%s: +1 Movement on every line, mounts included",
    (unit) => {
      const before = statsOf(unit, false);
      const after = statsOf(unit, true);
      for (const [name, m] of Object.entries(before))
        expect(after[name], name).toBe(m === "-" ? "-" : `${Number(m) + 1}`);
    },
  );

  it("the Glade Riders' Elven Steeds move 10", () => {
    expect(statsOf("glade-riders", true)["Elven Steed"]).toBe("10");
  });
});
