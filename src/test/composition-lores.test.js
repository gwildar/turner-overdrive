import { describe, it, expect } from "vitest";
import catalog from "../data/battle-builder-catalog.json";
import { bbToList } from "../parsers/from-battle-builder.js";
import { armyFromList } from "../parsers/army-from-list.js";
import { ARMY_COMPOSITIONS } from "../data/army-compositions.js";
import { LORE_NAME_TO_KEY } from "../data/spells.js";

/**
 * A Battle Builder list's casters, without the lore a composition grants:
 * Battle Builder offers every lore its army may know, so the list alone
 * doesn't show where the lore came from
 * @param {string} faction - e.g. "beastmen-brayherds"
 * @param {string} template - the composition, e.g. "wild-herd"
 * @param {string[]} slugs - its units
 * @param {string} lore - the lore to take out, e.g. "primal-magic"
 */
const casters = (faction, template, slugs, lore) => {
  const list = bbToList(
    {
      factionId: `tow/${faction}`,
      forceTemplateId: `tow/${faction}/${template}`,
      // each a Wizard: its first lore chosen
      units: slugs.map((s) => {
        const id = `tow/${faction}/${s}`;
        const lore = /** @type {any} */ (catalog).units[id].g[`${s}-lore`];
        return {
          unitEntryId: id,
          quantity: 1,
          selectedOptions: [
            { groupId: `${s}-lore`, optionId: Object.keys(lore.o)[0] },
          ],
        };
      }),
    },
    /** @type {any} */ (catalog),
  );
  for (const u of list.units) u.lores = u.lores.filter((l) => l !== lore);
  return armyFromList(list).units;
};

// A lore an Army of Infamy lets its Wizards know comes from the
// composition, not from the list (tow.whfb.app: Ancient Sorcery, Primal
// Magic, Troll Tongue, In Tune With Nature)
describe("a composition's lores", () => {
  it("Wild Herd: the Lore of Primal Magic for Bray-Shamans", () => {
    const units = casters(
      "beastmen-brayherds",
      "wild-herd",
      ["bray-shaman", "great-bray-shaman"],
      "primal-magic",
    );
    for (const u of units) expect(u.lores, u.name).toContain("primal-magic");
  });

  it("Centigor Warherds: the Lore of Primal Magic for Bray-Shamans", () => {
    const [shaman] = casters(
      "beastmen-brayherds",
      "centigor-warherds",
      ["bray-shaman"],
      "primal-magic",
    );
    expect(shaman.lores).toContain("primal-magic");
  });

  it("Troll Horde: the Lore of Troll Magic for Orc and Goblin Shamans", () => {
    const units = casters(
      "orc-and-goblin-tribes",
      "troll-horde",
      ["orc-weirdboy", "goblin-oddgit", "night-goblin-oddgit"],
      "troll-magic",
    );
    for (const u of units) expect(u.lores, u.name).toContain("troll-magic");
  });

  it("Host of Talsyn: the Lore of the Wilds for Mages, Treeman Ancients and Branchwraiths", () => {
    const units = casters(
      "wood-elf-realms",
      "host-of-talsyn",
      ["spellsinger", "treemen-ancients", "branchwraiths"],
      "the-wilds",
    );
    for (const u of units) expect(u.lores, u.name).toContain("the-wilds");
  });

  it("isn't given by another composition", () => {
    const [shaman] = casters(
      "beastmen-brayherds",
      "grand-army",
      ["bray-shaman"],
      "primal-magic",
    );
    expect(shaman.lores).not.toContain("primal-magic");
  });

  it("is a known lore", () => {
    const unknown = Object.values(ARMY_COMPOSITIONS).flatMap((c) =>
      c.rules.flatMap((r) =>
        (r.magic ?? []).filter((m) => !LORE_NAME_TO_KEY[m]),
      ),
    );
    expect(unknown).toEqual([]);
  });
});
