import { test, expect } from "@playwright/test";
import path from "node:path";
import { importList, failOnPageErrors } from "./helpers.js";

test("charge odds: an opponent's list, two units, and the odds as they change", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "bretonnia.owb.json");
  await page.click("#charge-odds-btn");
  await expect(page).toHaveURL(/charge-odds/);
  await page.setInputFiles(
    "#file-input",
    path.resolve("src/test/fixtures/warriors-of-chaos.bb.json"),
  );
  const odds = page.locator("[data-odds]");
  await expect(odds).toContainText("Win");

  await page
    .locator('[data-side="0"][data-pick="unit"]')
    .selectOption({ label: "Knights of the Realm x20" });
  const before = await odds.textContent();
  await page.click('[data-charger="1"]');
  await expect(odds).not.toHaveText(before ?? "");

  // a rule left out opens its text
  await page.locator("[data-not-counted] summary").click();
  await page.locator("[data-not-counted] [data-info]").first().click();
  await expect(page.locator("#info-sheet")).toBeVisible();
  await page.keyboard.press("Escape");

  // the list is still there after a reload
  await page.reload();
  await expect(odds).toContainText("Win");
  await page.click("#change-opponent-btn");
  await expect(page.locator("#file-input")).toBeAttached();
  await page.click("#back-btn");
  await expect(page.locator("#start-game-btn")).toBeVisible();
  noErrors();
});

test("charge odds with no army: back to the start", async ({ page }) => {
  await page.goto("/charge-odds");
  await expect(page.locator("#file-input")).toBeAttached();
  await expect(page).not.toHaveURL(/charge-odds/);
});
