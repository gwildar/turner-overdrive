/**
 * What the rules-text report flags (scripts/rules-text/missing-facts.mjs)
 */
import { describe, it, expect } from "vitest";
import {
  missingFacts,
  onlySaid,
} from "../../scripts/rules-text/missing-facts.mjs";

describe("missing facts", () => {
  it("a number and a limit ours doesn't give", () => {
    expect(
      missingFacts(
        "Loses D3 Wounds on a 4+ for the remainder of the game, to a minimum of 1.",
        "Loses Wounds on a 4+.",
      ),
    ).toEqual({
      numbers: ["D3", "1"],
      phrases: ["remainder of the game", "minimum"],
    });
  });

  it("nothing when ours says it in other words", () => {
    expect(
      missingFacts(
        "Single use. The armour value cannot be improved. Applies only against models charged this turn.",
        "Once per game. Its save can't be improved. Only vs enemies charged.",
      ),
    ).toEqual({ numbers: [], phrases: [] });
  });
});

describe("only said", () => {
  const official =
    "Each time, the wearer suffers a -1 modifier to its Toughness characteristic for the remainder of the game.";

  it("a lasting change to a characteristic, with only words for it", () => {
    expect(onlySaid(official, { name: "x", effect: "-1 T" })).toEqual([
      "lasts for the game, not recorded",
      "changes a characteristic, only in words",
    ]);
  });

  it("nothing once it's recorded", () => {
    expect(onlySaid(official, { name: "x", tracks: {} })).toEqual([]);
  });
});
