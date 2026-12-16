import { describe, it, expect, beforeEach } from "vitest";
import { parseArmyList } from "../army.js";
import { bbToList } from "../parsers/from-battle-builder.js";
import { resolveMagicItems, resolveSpecialRules } from "../parsers/resolve.js";
import { renderPledgesContext, pledgesView } from "../scoring/views/pledges.js";
import catalog from "../data/battle-builder-catalog.json";

const B = "tow/kingdom-of-bretonnia";
const PLEDGE = (kind, slug) => `${B}/${kind}-pledges-of-honour/${slug}`;
const ruleNames = (unit) => unit.specialRules.map((r) => r.displayName);

let army;
beforeEach(() => {
  localStorage.clear();
  army = parseArmyList(
    bbToList(
      {
        factionId: B,
        forceTemplateId: `${B}/questing-host`,
        units: [
          {
            unitEntryId: `${B}/questing-knights`,
            quantity: 6,
            traitIds: [PLEDGE("knightly", "pledge-of-swift-rebuttal")],
          },
          {
            unitEntryId: `${B}/paladin`,
            selectedOptions: [
              { groupId: "paladin-vow", optionId: "the-questing-vow" },
            ],
            traitIds: [PLEDGE("noble", "pledge-of-victory")],
          },
          { unitEntryId: `${B}/battle-pilgrims-grail-reliquae`, quantity: 8 },
          { unitEntryId: `${B}/mounted-knights-of-the-realm`, quantity: 5 },
        ],
      },
      catalog,
    ),
  );
});
const unit = (re) => army.units.find((u) => re.test(u.name));

describe("Questing Host", () => {
  it("is the Questing Host composition", () => {
    expect(army.composition).toBe("questing-host");
  });

  it("models with the Questing Vow get Holy Weapons and Warriors of Faith", () => {
    for (const u of [unit(/Questing Knight/), unit(/Paladin/)]) {
      expect(ruleNames(u)).toEqual(
        expect.arrayContaining(["Holy Weapons", "Warriors of Faith"]),
      );
    }
  });

  it("Warriors of Faith gives them a 5+ ward on their cards", () => {
    const [rule] = resolveSpecialRules("Warriors of Faith");
    expect(rule.ward).toBe("5+");
    expect(unit(/Questing Knight/).ward).toBe("5+");
    expect(unit(/Knight of the Realm/).ward).not.toBe("5+");
  });

  it("knights without the Questing Vow don't, but are Questing Heroes", () => {
    const knights = unit(/Knight of the Realm/);
    expect(ruleNames(knights)).not.toContain("Holy Weapons");
    expect(ruleNames(knights)).toContain("Questing Heroes");
  });

  it("the Battle Pilgrims (Grail Reliquae) get Acts of Gallantry", () => {
    expect(ruleNames(unit(/Pilgrim/))).toContain("Acts of Gallantry");
  });

  it("all twelve pledges are known", () => {
    const names = [
      "Pledge of Conquest",
      "Pledge of the Duel",
      "Pledge of the Hunter",
      "Pledge of the Mage-slayer",
      "Pledge of Victory",
      "Pledge of Wrath",
      "Pledge of the Beast-slayer",
      "Pledge of Liberation",
      "Pledge of Honourable Warfare",
      "Pledge of Protection",
      "Pledge of Swift Rebuttal",
      "Pledge of Annihilation",
    ];
    expect(resolveMagicItems(names).map((i) => i.name)).toEqual(names);
  });

  it("lists sworn pledges on the Scoring step, with who swore them", () => {
    const text = renderPledgesContext(army).replace(/<[^>]+>/g, " ");
    expect(text).toContain("Pledge of Victory");
    expect(text).toContain("Pledge of Swift Rebuttal");
    expect(text).toMatch(/Paladin/);
    expect(text).toContain("100 Victory Points");
  });

  it("draws each pledge as a row: its effect, then who swore it", () => {
    const row = pledgesView(army)?.rows.find(
      (r) => r.name === "Pledge of Victory",
    );
    expect(row?.pills).toEqual([]);
    expect(row?.lines.map((l) => l.text).join(" | ")).toMatch(
      /100 Victory Points.* \| .*Paladin/,
    );
  });

  it("other compositions don't get Questing Host rules", () => {
    const grand = parseArmyList(
      bbToList(
        {
          factionId: B,
          forceTemplateId: `${B}/grand-army`,
          units: [{ unitEntryId: `${B}/questing-knights`, quantity: 6 }],
        },
        catalog,
      ),
    );
    expect(ruleNames(grand.units[0])).not.toContain("Holy Weapons");
  });
});
