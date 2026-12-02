import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, failOnPageErrors } from "./helpers.js";

test("the army list: every unit's profile and rules, from any step", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "aliénor-de-parravon-.owb.json");
  await startGameDirectly(page);
  await page.goto("/game/1/strategy/command");

  await page.locator("[data-army-list]").click();
  const list = page.locator("#army-list");
  await expect(list).toContainText("Pegasus Knights");
  await expect(list).toContainText("Barded Pegasus");
  // a rule opens its sheet over the list; Escape closes just the rule
  await list.locator("[data-info]").first().click();
  await expect(page.locator("#info-sheet")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#info-sheet")).toHaveCount(0);
  await expect(list).toBeVisible();

  // find a unit
  await page.fill("#army-list-search", "pegasus knight");
  await expect(list.locator("[data-army-list-unit]:visible")).toHaveCount(1);

  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  noErrors();
});
