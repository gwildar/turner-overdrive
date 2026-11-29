import { test, expect } from "@playwright/test";
import { importList, stepTitle, failOnPageErrors } from "./helpers.js";

// Armies covering casters, Renegade drafts, Battle Builder, random movers,
// and Vampire Counts / Tomb Kings (no Break tests)
const ARMIES = [
  "bretonnian-exiles.owb.json",
  "dark-elves.owb.json",
  "orc-and-goblin-squigs.owb.json",
  "mc-skeleton-horde.owb.json",
  "dark-elves-monster-mash.bb.json",
];

for (const army of ARMIES) {
  test(`${army}: set up a game and play a whole turn`, async ({ page }) => {
    const noErrors = failOnPageErrors(page);
    await importList(page, army);
    await page.click("#start-game-btn");

    // spells (if any casters), unit assignment, scenario, deployment
    while (!page.url().endsWith("/first-turn")) {
      const before = page.url();
      await page.click("#next-btn");
      await expect(page).not.toHaveURL(before);
    }
    await page.click("#first-you-btn");
    await expect(page).toHaveURL(/\/game\/1\//);

    // every step of your turn, until it hands over to the opponent
    const steps = [];
    while (page.url().includes("/game/")) {
      await expect(stepTitle(page)).not.toBeEmpty();
      steps.push(await stepTitle(page).textContent());
      const before = page.url();
      await page.click("#next-btn");
      await expect(page).not.toHaveURL(before);
    }
    await expect(page).toHaveURL(/\/opponent\/1\//);
    expect(steps).toContain("Choose & Fight Combat");
    expect(steps.at(-1)).toBe("Scoring");
    noErrors();
  });
}
