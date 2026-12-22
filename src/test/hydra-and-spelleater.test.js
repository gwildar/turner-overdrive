import { defined } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import fs from "fs";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import { resolveMagicShootingWeapons } from "../parsers/weapons.js";
import { renderShootingContext } from "../shooting/views/shooting.js";
import catalog from "../data/battle-builder-catalog.json";
import { loadArmy } from "./helpers.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("War Hydra's Fiery Breath: S = remaining Wounds", () => {
  beforeEach(() => localStorage.clear());

  it("a Battle Builder list gets the Dark Elves breath, not the Salamander's", () => {
    const json = JSON.parse(
      fs.readFileSync(
        "src/test/fixtures/dark-elves-monster-mash.bb.json",
        "utf8",
      ),
    );
    const army = parseArmyList(bbToList(json, catalog));
    const hydra = defined(army.units.find((u) => /Hydra/.test(u.name)));
    expect(hydra.shootingWeapons.map((w) => w.s)).toEqual(["W"]);
    expect(text(renderShootingContext(army))).toContain("S = Wounds left");
  });

  it("shows S = Wounds left on an Old World Builder list too", () => {
    const army = loadArmy("de-renegade-draft");
    expect(text(renderShootingContext(army))).toContain("S = Wounds left");
  });
});

describe("magic weapons in the Shooting phase", () => {
  it("the Spelleater Axe is a hand weapon: not a shooting weapon", () => {
    const items = resolveMagicItems(["Spelleater Axe"]);
    expect(resolveMagicShootingWeapons(items)).toEqual([]);
  });

  it("missile weapons read their range however it's written", () => {
    const ranges = [
      "Staff of the Lost Sun",
      "Death Globe",
      "The Spear of Kurnous",
    ].map((n) => resolveMagicShootingWeapons(resolveMagicItems([n]))[0]?.range);
    expect(ranges).toEqual(['12"', '9"', '18"']);
  });

  it("the Exiles' Paladin isn't listed as a shooting unit", () => {
    const army = loadArmy("bretonnian-exiles");
    expect(text(renderShootingContext(army))).not.toContain("Spelleater Axe");
  });
});

describe("War Hydra's rules, from a list that spaces its ellipsis", () => {
  // the list says "If One Head is Severed … Another Takes Its Place": the
  // draft's rule (neither the legacy War Hydra nor v1.5's has it)
  it.each(["v1.5.2.2"])(
    "%s: If One Head is Severed is one rule, with its text",
    async (version) => {
      const { saveSupplementVersion } = await import("../state.js");
      localStorage.clear();
      saveSupplementVersion("de-renegade", version);
      const hydra = defined(
        loadArmy("tsn-june").units.find((u) => u.name.startsWith("War Hydra")),
      );
      const heads = hydra.specialRules.filter((r) =>
        /if one head/i.test(r.displayName ?? ""),
      );
      expect(heads).toHaveLength(1);
      expect(heads[0].id).toBe("if one head is severed");
      saveSupplementVersion("de-renegade", "v1.5");
    },
  );

  it.each([
    ["v1.5", "D3"],
    ["v1.5.2.2", "D3+1"],
  ])("%s: Stomp Attacks is named with the profile's %s", async (version, d) => {
    const { saveSupplementVersion } = await import("../state.js");
    localStorage.clear();
    saveSupplementVersion("de-renegade", version);
    const hydra = defined(
      loadArmy("tsn-june").units.find((u) => u.name.startsWith("War Hydra")),
    );
    expect(hydra.stomp).toBe(d);
    expect(hydra.specialRules.map((r) => r.displayName)).toContain(
      `Stomp Attacks (${d})`,
    );
    saveSupplementVersion("de-renegade", "v1.5");
  });
});
