import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, failOnPageErrors } from "./helpers.js";

test("Choose & Fight: units, General and BSB aids, Leadership and combat result", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "bretonnian-exiles.owb.json");
  await startGameDirectly(page);
  await page.goto("/game/1/combat/choose-fight");

  const headings = page.locator("main h3");
  await expect(headings.filter({ hasText: "Combat Units" })).toBeVisible();
  await expect(
    headings.filter({ hasText: "Static Combat Bonuses" }),
  ).toHaveCount(0);
  // no Break Test panel: the General's and BSB's aids are on the cards
  await expect(headings.filter({ hasText: "Break Test" })).toHaveCount(0);
  await expect(page.locator("main")).toContainText("Inspiring Presence");
  await expect(page.locator("main")).toContainText("Hold Your Ground");
  await page
    .locator('main [data-info="aid:inspiring-presence"]', {
      hasText: "\u{1F451}",
    })
    .first()
    .click();
  await expect(page.locator("#info-sheet")).toContainText("Inspiring Presence");

  // a Leadership pill on every unit card
  const cards = page.locator("main .bg-wh-card:has([title='Leadership'])");
  expect(await cards.count()).toBeGreaterThan(5);
  // static combat result and musician beside it, on units that have them
  await expect(
    page.locator("main [title^='Combat result']").first(),
  ).toBeVisible();
  await expect(page.locator("main [title^='Musician']").first()).toBeVisible();
  noErrors();
});

test("Vampire Counts get no Break Test panel", async ({ page }) => {
  await importList(page, "vampire-counts.owb.json");
  await startGameDirectly(page);
  await page.goto("/game/1/combat/choose-fight");
  await expect(
    page.locator("main h3").filter({ hasText: "Combat Units" }),
  ).toBeVisible();
  await expect(
    page.locator("main h3").filter({ hasText: "Break Test" }),
  ).toHaveCount(0);
});
