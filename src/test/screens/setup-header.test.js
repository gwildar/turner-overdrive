import { describe, it, expect } from "vitest";
import { loadArmy } from "../helpers.js";
import { renderSetupHeader } from "../../screens/setup-header.js";

describe("setup header", () => {
  it.each(["spells", "characters", "scenario", "deploy", "first-turn"])(
    "has the army list button on the %s screen",
    (phase) => {
      const army = loadArmy("dark-elves");
      const el = document.createElement("div");
      el.innerHTML = renderSetupHeader(army, phase);
      expect(el.querySelector("[data-army-list]")).not.toBeNull();
      expect(el.querySelector("#setup-new-game-btn")).not.toBeNull();
    },
  );
});
