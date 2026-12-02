// Runs on its own (project "update"): it changes the served service worker.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { importList, startGameDirectly, stepTitle } from "./helpers.js";

const SW = "dist/sw.js";

test("a new version waits during a game, then applies after it", async ({
  page,
}) => {
  await importList(page, "bretonnian-exiles.owb.json");
  await startGameDirectly(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto("/game/1/combat/choose-fight");
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);

  // "deploy" a new version: any change to the service worker file
  const original = fs.readFileSync(SW, "utf8");
  fs.writeFileSync(SW, `${original}\n// e2e: new version\n`);
  try {
    await page.evaluate(() => (window.__sameDocument = true));
    await page.evaluate(async () =>
      (await navigator.serviceWorker.getRegistration()).update(),
    );
    await page.waitForFunction(
      async () => !!(await navigator.serviceWorker.getRegistration()).waiting,
    );

    // mid-game: no reload
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => window.__sameDocument === true)).toBe(
      true,
    );

    // leaving the game applies it (the page reloads into the new version)
    page.once("dialog", (d) => d.accept());
    await page.click("#new-game-btn");
    await page.waitForFunction(() => window.__sameDocument !== true);
    await page.waitForFunction(
      async () => !(await navigator.serviceWorker.getRegistration()).waiting,
    );
  } finally {
    fs.writeFileSync(SW, original);
  }
});
