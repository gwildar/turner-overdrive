import { expect } from "@playwright/test";
import path from "node:path";

const FIXTURES = path.resolve("src/test/fixtures");

/** A test army list from src/test/fixtures */
const fixture = (name) => path.join(FIXTURES, name);

/**
 * Import an army list on the start screen and wait for its army card.
 * @param {import("@playwright/test").Page} page
 * @param {string} file - a fixture file name
 */
export async function importList(page, file) {
  await page.goto("/");
  await page.setInputFiles("#file-input", fixture(file));
  await expect(page.locator("#start-game-btn")).toBeVisible();
}

/**
 * Add another army from the army library (with armies already saved),
 * and wait for its army card.
 * @param {import("@playwright/test").Page} page
 * @param {string} file - a fixture file name
 */
export async function importAnother(page, file) {
  await page.goto("/");
  await page.click("#add-army-btn");
  await page.setInputFiles("#file-input", fixture(file));
  await expect(page.locator("#start-game-btn")).toBeVisible();
}

/**
 * Skip the pre-game screens: a game in progress on your turn, round 1.
 * @param {import("@playwright/test").Page} page
 */
export async function startGameDirectly(page) {
  await page.evaluate(() => {
    localStorage["tow-first-turn"] = JSON.stringify("you");
    localStorage["tow-round"] = "1";
    localStorage["tow-phase-index"] = "0";
  });
}

/** The current step's title */
export const stepTitle = (page) => page.locator("main h2").first();

/**
 * Fail the test on any uncaught error in the page.
 * @param {import("@playwright/test").Page} page
 */
export function failOnPageErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return () => expect(errors, "errors in the page").toEqual([]);
}
