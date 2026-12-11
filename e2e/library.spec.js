import { test, expect } from "@playwright/test";
import {
  importList,
  importAnother,
  startGameDirectly,
  failOnPageErrors,
} from "./helpers.js";

/** An army's row in the library, by its name */
const row = (page, name) => page.locator("[data-army-id]", { hasText: name });

/** Open a row's ⋯ menu and click an item */
async function menu(rowLocator, item) {
  await rowLocator.locator("[data-menu] summary").click();
  await rowLocator.locator(`[data-menu] ${item}`).click();
}

test.beforeEach(async ({ page }) => {
  await importList(page, "bretonnian-exiles.owb.json");
  await importAnother(page, "wood-elves.owb.json");
});

test("saved armies stay after a reload, and a game in progress is protected", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/");
  await page.reload();
  await expect(page.locator("[data-army-id]")).toHaveCount(2);
  await expect(row(page, "SBC Wild Hunt")).toContainText("in play");

  // play the other army, then start a game with it
  await row(page, "Bretonnian Exiles").locator("[data-play]").click();
  await expect(page).toHaveURL(/\/army$/);
  await startGameDirectly(page);
  await page.goto("/");
  await expect(page.locator("#game-in-progress")).toBeVisible();

  // switching army warns, and OK ends the game
  page.once("dialog", (d) => {
    expect(d.message()).toContain("This ends your current game with");
    d.accept();
  });
  await row(page, "SBC Wild Hunt").locator("[data-play]").click();
  await expect(page).toHaveURL(/\/army$/);
  await expect(page.locator("main h2").first()).toHaveText("SBC Wild Hunt");
  await expect(page.locator("#start-game-btn")).toHaveText(/Start Game/);
  noErrors();
});

test("folders: add one, move an army in, close it", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto("/");
  page.once("dialog", (d) => d.accept("Club night"));
  await page.click("#add-folder-btn");
  const folder = page.locator("[data-folder-id]", { hasText: "Club night" });
  await expect(folder).toBeVisible();

  await menu(row(page, "SBC Wild Hunt"), "[data-move-to]");
  await expect(folder).toContainText("(1)");
  await folder.locator("[data-toggle-folder]").click();
  await expect(row(page, "SBC Wild Hunt")).toHaveCount(0);
  await folder.locator("[data-toggle-folder]").click();
  await expect(row(page, "SBC Wild Hunt")).toBeVisible();
  noErrors();
});

test("delete an army: gone after a reload", async ({ page }) => {
  await page.goto("/");
  page.once("dialog", (d) => d.accept());
  await menu(row(page, "Bretonnian Exiles"), "[data-delete]");
  await expect(row(page, "Bretonnian Exiles")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("[data-army-id]")).toHaveCount(1);
});
