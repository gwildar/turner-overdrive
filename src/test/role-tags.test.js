/**
 * Roles read the same on every panel: 👑 GENERAL, 🚩 BSB, ✨ WIZARD after
 * the name, as on the combat card
 */
import { describe, it, expect } from "vitest";
import { loadArmy } from "./helpers.js";
import { defined, findAll } from "./typed.js";
import { movementStatsView } from "../movement/views/movement.js";
import { renderPanel } from "../widgets/render.js";
import { roleTags } from "../utils/roles.js";

describe("role tags", () => {
  it("the Movement panel names the General and the BSB with their words", () => {
    const army = loadArmy("bretonnian-exiles");
    const d = document.createElement("div");
    d.innerHTML = renderPanel(movementStatsView(army));
    const nameOf = (/** @type {(u: any) => boolean} */ is) => {
      const unit = defined(army.units.find(is));
      return defined(
        findAll(d, `[data-row="${unit.id}"] [data-row-name]`)[0],
      ).textContent?.replace(/\s+/g, " ");
    };
    expect(nameOf((u) => u.isGeneral)).toContain("\u{1F451} GENERAL");
    expect(nameOf((u) => u.isBSB)).toContain("\u{1F6A9} BSB");
  });

  it("a tag says its role in full to a screen reader", () => {
    expect(roleTags({ isBSB: true })).toContain(
      'aria-label="Battle Standard Bearer"',
    );
  });
});

describe("a long name with its tags", () => {
  it("keeps the name on one line; its tags wrap under it", async () => {
    const { renderRow } = await import("../widgets/render.js");
    const d = document.createElement("div");
    d.innerHTML = renderRow({
      unitId: "w",
      name: "Wazzock da Grand Vizzerler (Ogdruz)",
      icons: roleTags({ isGeneral: true, isCaster: true }),
      pills: [],
      lines: [],
      chips: [],
      bands: [],
      joined: [],
    });
    const name = defined(d.querySelector("[data-row-name]"));
    expect(name.className).toContain("flex-wrap");
    expect(name.firstElementChild?.className).toContain("whitespace-nowrap");
    expect(name.firstElementChild?.textContent).toBe(
      "Wazzock da Grand Vizzerler (Ogdruz)",
    );
  });
});
