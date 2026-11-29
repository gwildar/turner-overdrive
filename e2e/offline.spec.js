import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, stepTitle } from "./helpers.js";

test("once loaded, a game step reloads with no network", async ({
  page,
  context,
}) => {
  await importList(page, "bretonnian-exiles.owb.json");
  await startGameDirectly(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.goto("/game/1/combat/choose-fight");
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(
    true,
  );

  await context.setOffline(true);
  await page.reload();
  await expect(stepTitle(page)).toHaveText(/Choose & Fight/);
  await context.setOffline(false);
});
