import { testArmy } from "./typed.js";
import { describe, it, expect, beforeEach } from "vitest";
import { renderShootingContext } from "../context/shooting.js";
import {
  renderMagicItemsContext,
  renderVirtuesContext,
} from "../context/items.js";
import {
  renderDefensiveStatsContext,
  renderCombatLeadershipContext,
} from "../context/combat-weapons.js";
import { resolveMagicItems } from "../parsers/resolve.js";
import { saveCharacterAssignments } from "../state.js";
import { loadArmy, startGame, combatCardText } from "./helpers.js";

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
    const army = testArmy({ units: [{ name: "Hero", magicItems: [blade] }] });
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

describe("Rally Leadership", () => {
  it("a musician's Steadying Rhythm: +1 to rally, with the musician shown", () => {
    const html = renderCombatLeadershipContext(
      loadArmy("bretonnian-exiles"),
      "Rally Leadership",
      { rally: true },
    );
    // Yeomen Guard: Ld 6, a musician; Warband doesn't apply whilst fleeing
    expect(text(html)).toMatch(/Yeomen Guard[^|]*Ld\s*6\s*▸\s*7/);
    // the 🎺 opens Steadying Rhythm
    expect(html).toMatch(
      /data-info="rule:steadying rhythm:plain"[^>]*title="Musician: Steadying Rhythm/,
    );
  });

  it("the Break Test list is unchanged", () => {
    const html = renderCombatLeadershipContext(loadArmy("bretonnian-exiles"));
    expect(html).not.toContain('title="Musician');
  });
});

describe("Max Declarable Charge flags", () => {
  it("Terror (from a mount) and Impetuous (from a virtue)", async () => {
    const { renderChargeContext } = await import("../context/charge.js");
    const html = text(renderChargeContext(loadArmy("bretonnia")));
    // the Duke rides a Hippogryph (Terror); the Paladin has the Impetuous Knight virtue
    expect(html).toMatch(
      /Duke (?:\S+ )?Charge [^A-Za-z]*(?:Fly [^A-Za-z]*)?Swift \+3" Terror/,
    );
    expect(html).toMatch(
      /Paladin (?:\S+ )?Charge [^A-Za-z]*(?:Fly [^A-Za-z]*)?Swift \+3" Virtue \+3" Impetuous/,
    );
  });
});

describe("combat card rules line", () => {
  it("Finest Warhorses and Peasantry; Counter Charge in the opponent's turn", () => {
    const army = loadArmy("bretonnia");
    startGame(army);
    const knights = combatCardText(army, "Knights of the Realm");
    // (Lance Formation is its formation line: "Lance 1·2·3·1")
    for (const rule of ["First Charge", "Finest Warhorses"])
      expect(knights).toContain(rule);
    // a charge reaction: both count as charging, in your opponent's turn
    expect(knights).not.toContain("Counter Charge");
    expect(
      combatCardText(army, "Knights of the Realm", { opponent: true }),
    ).toContain("Counter Charge");
    expect(combatCardText(army, "Peasant Bowmen")).toContain("Peasantry");
  });
});
