import { test, expect } from "@playwright/test";
import { importList, failOnPageErrors } from "./helpers.js";

const next = (page) => page.click("#next-btn");
const spendButton = (page) => page.locator("header [data-spend]");
const sheet = (page) => page.locator("#spend-sheet");
const close = (page) => sheet(page).locator("button[data-close]").click();

/** To the Scenario screen of a new game, and on with this choice */
async function chooseWinds(page, winds) {
  await importList(page, "bretonnian-exiles.bb.json");
  await page.click("#start-game-btn");
  await next(page);
  await expect(page).toHaveURL(/\/scenario-setup$/);
  await page.locator(`[name=winds][value=${winds}]`).check();
  await next(page);
}

/** From Deployment, into your first turn */
async function start(page) {
  await expect(page).toHaveURL(/\/deployment$/);
  await next(page);
  await page.click("#first-you-btn");
  await expect(page).toHaveURL(/\/game\/1\//);
}

test("Channelling: dice before spells, spent in either place", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await chooseWinds(page, "channelling");
  await expect(page).toHaveURL(/\/winds-of-magic$/);
  const add = page.locator('[data-dice][data-by="1"]').first();
  for (let i = 0; i < 3; i++) await add.click();
  await next(page);

  // a die to re-roll a spell
  await expect(page).toHaveURL(/\/spell-selection$/);
  await expect(spendButton(page)).toContainText("3");
  await spendButton(page).click();
  await sheet(page).locator('[data-by="-1"]').first().click();
  await close(page);
  await expect(spendButton(page)).toContainText("2");
  await next(page);

  await start(page);
  await spendButton(page).click();
  await sheet(page).locator('[data-by="-1"]').first().click();
  await close(page);
  await expect(spendButton(page)).toContainText("1");
  // saved, not only drawn
  await page.reload();
  await expect(spendButton(page)).toContainText("1");
  noErrors();
});

test("Ploys: drawn after spells, one used in the game", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await chooseWinds(page, "ploys");
  await expect(page).toHaveURL(/\/spell-selection$/);
  await next(page);
  await expect(page).toHaveURL(/\/winds-of-magic$/);
  for (const [i, roll] of ["7", "8"].entries()) {
    await page.locator("[data-ploy-draw]").selectOption(roll);
    await expect(page.locator("[data-ploy-do=remove]")).toHaveCount(i + 1);
  }
  await next(page);

  await start(page);
  await expect(spendButton(page)).toContainText("2");
  await spendButton(page).click();
  await sheet(page).locator("[data-ploy-do=use]").first().click();
  await expect(sheet(page)).toContainText("You've used your ploy");
  await close(page);
  await expect(spendButton(page)).toContainText("1");
  noErrors();
});

test("a ruse: rolled with the spells, used in your opponent's turn", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await chooseWinds(page, "none");
  await expect(page).toHaveURL(/\/spell-selection$/);
  await page
    .locator("[data-ruse]")
    .first()
    .selectOption({ label: "3 Spell Thief" });
  await expect(page.locator("[data-caster]").first()).toContainText(
    "can't cast it again this game",
  );
  await next(page);
  await next(page);
  await page.click("#first-opponent-btn");
  await expect(page).toHaveURL(/\/opponent\/1\//);
  await expect(page.locator("main")).toContainText("Ruse: Spell Thief");

  await spendButton(page).click();
  const row = sheet(page)
    .locator("[data-spend-row]")
    .filter({ hasText: "Ruse: Spell Thief" });
  await row.getByRole("button").click();
  await expect(row).toContainText("used in round 1");
  noErrors();
});
