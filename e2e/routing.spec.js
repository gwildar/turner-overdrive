import { test, expect } from "@playwright/test";
import {
  importList,
  startGameDirectly,
  stepTitle,
  failOnPageErrors,
} from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await importList(page, "bretonnian-exiles.owb.json");
  await startGameDirectly(page);
});

test("deep links, Next/Previous, browser back/forward and reload", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/game/1/combat/choose-fight");
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);

  await page.click("#next-btn");
  await expect(page).toHaveURL(/\/game\/1\/scoring\/scoring$/);
  await page.goBack();
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);
  await page.goForward();
  await expect(page).toHaveURL(/\/scoring\/scoring$/);
  await page.click("#prev-btn");
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);

  await page.reload();
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);
  noErrors();
});

test("old #/ links go to the same screen", async ({ page }) => {
  // an old link opens the app afresh (from another page, not a hash change)
  await page.goto("/about");
  await page.goto("/#/game/1/strategy/conjuration");
  await expect
    .poll(() => new URL(page.url()).pathname)
    .toBe("/game/1/strategy/conjuration");
  await expect(stepTitle(page)).toHaveText("Conjuration");
});

test("an unknown path, and Continue Game, return to the game", async ({
  page,
}) => {
  await page.goto("/game/1/strategy/conjuration");
  await page.goto("/no/such/page");
  await expect(stepTitle(page)).toHaveText("Conjuration");

  await page.click("#manage-army-btn");
  await expect(page).toHaveURL(/\/$/);
  await page.click("#start-game-btn");
  await expect(stepTitle(page)).toHaveText("Conjuration");
});
