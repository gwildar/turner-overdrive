import { describe, it, expect, afterEach } from "vitest";
import { loadArmy, startGame } from "./helpers.js";
import { openArmyList } from "../tools/army-list-sheet.js";

describe("army list sheet", () => {
  afterEach(() => {
    document.getElementById("army-list")?.remove();
  });

  it("shows a mount's special rules on its rider's card", () => {
    startGame(loadArmy("de-renegade-draft"));
    openArmyList();
    const hag = document.querySelector('[data-army-list-unit^="death hag"]');
    const mountRules = hag?.querySelector("[data-mount-rules]");
    expect(mountRules?.textContent).toContain("Cauldron of Blood");
    expect(mountRules?.textContent).toMatch(/Impact Hits/);
    // the rider's own row names the rider, so each set is clearly whose
    expect(hag?.textContent).toContain("Death Hag rules");
  });
});
