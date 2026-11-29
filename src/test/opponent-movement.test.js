import { describe, it, expect, beforeEach } from "vitest";
import { renderShootingContext } from "../context/shooting.js";
import {
  renderMagicItemsContext,
  renderVirtuesContext,
} from "../context/items.js";
import { renderDefensiveStatsContext } from "../context/combat-weapons.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import { saveCharacterAssignments } from "../state.js";
import { loadArmy } from "./helpers.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

beforeEach(() => {
  localStorage.clear();
  saveCharacterAssignments({});
});

describe("Your opponent's Movement phase", () => {
  it("Stand & Shoot: your shooting units, without Cumbersome weapons", () => {
    const html = text(
      renderShootingContext(loadArmy("bretonnian-exiles"), {
        chargeReaction: true,
      }),
    );
    expect(html).toContain("Stand & Shoot");
    expect(html).toMatch(/Peasant Bowm/);
    // the Bombard is Cumbersome: it can't Stand & Shoot
    expect(html).not.toContain("Bombard");
  });

  it("charging items and virtues only on your turn", () => {
    const army = loadArmy("bretonnian-exiles");
    expect(text(renderMagicItemsContext(army, "movement", null))).not.toContain(
      "Banner of Chalons",
    );
    expect(text(renderVirtuesContext(army, "movement", null))).not.toContain(
      "Impetuous Knight",
    );
    // still on your Declare Charges step
    expect(
      text(renderMagicItemsContext(army, "movement", "declare-charges")),
    ).toContain("Banner of Chalons");
  });

  it("an item that charges and fights: not in their Movement, still in combat", () => {
    const [blade] = resolveMagicItems(["Berserker Blade"]);
    const army = { units: [{ name: "Hero", magicItems: [blade] }] };
    expect(renderMagicItemsContext(army, "movement", null)).toBe("");
    expect(text(renderMagicItemsContext(army, "combat", null))).toContain(
      "Berserker Blade",
    );
  });
});

describe("Your opponent's Shooting: Your Units", () => {
  it("Warband Leadership with ranks, as on the combat cards", () => {
    const html = text(
      renderDefensiveStatsContext(loadArmy("bretonnian-exiles")),
    );
    // Yeomen Guard: Ld 6, Warband +3 ranks
    expect(html).toMatch(/Yeomen Guard[^|]*Ld\s*6\s*▸\s*9/);
  });
});
