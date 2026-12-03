import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, failOnPageErrors } from "./helpers.js";

test("Strategy steps show the items used in them: Orion's Cloak of Isha at Start of Turn, his Horn at Command", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "wood-elf-realms.owb.json");
  await startGameDirectly(page);

  await page.goto("/game/1/strategy/start-of-turn");
  await expect(page.locator("main h2").first()).toHaveText(/Start of Turn/i);
  await expect(page.locator("main")).toContainText("Cloak of Isha");

  // the army's only Command content is the Horn: the step isn't skipped
  await page.goto("/game/1/strategy/command");
  await expect(page.locator("main h2").first()).toHaveText(/Command/i);
  await expect(page.locator("main")).toContainText("Horn of the Wild Hunt");
  noErrors();
});
