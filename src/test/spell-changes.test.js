/** What each spell changes on a unit's card (src/data/spell-effects.js) */
import { describe, it, expect } from "vitest";
import { spellFacts } from "../data/spell-effects.js";

describe("what a spell changes", () => {
  it.each([
    ["Daemonic Vessel", { s: 1, a: 1, ap: -1 }],
    ["The Lady's Wrath", { s: 1, ap: -1 }],
    ["Daemonic Vigour", { t: 1, i: 1 }],
    ["Fleshy Abundance (Nurgle)", { t: 1, max: 7, notMonster: true }],
    ["Fury of Khaine", { a: 1 }],
    ["Evil Sun Shinin'", { ap: -1 }],
    ["Oaken Shield", { ward: "5+" }],
    ["Earthen Ramparts", { ward: "5+" }],
    ["Shield of Saphery", { ward: "5+" }],
    ["Great Bastion", { ward: "6+" }],
    ["Light of Protection", { ward: "6+" }],
    ["Portent of Warding", { ward: "6+" }],
    ["Rapid Regeneration", { regen: "5+" }],
    ["Ariel's Blessing", { regen: "5+" }],
  ])("%s", (name, change) => {
    expect(spellFacts(name).change).toEqual(change);
  });

  it.each(["Toothcracker", "Trollguts", "Glittering Robe", "Battle Lust"])(
    "%s depends on a roll or a charge, or changes no number",
    (name) => {
      expect(spellFacts(name).change).toBeUndefined();
    },
  );
});
