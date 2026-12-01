import { test, expect } from "@playwright/test";
import { importList } from "./helpers.js";

test("a stored Battle Builder list is converted again on start-up", async ({
  page,
}) => {
  await importList(page, "dark-elves-monster-mash.bb.json");
  const stored = await page.evaluate(() => ({
    original: JSON.parse(localStorage["tow-army-source"]).factionId,
    converted: !!localStorage["tow-army-source-converted"],
  }));
  expect(stored).toEqual({ original: "tow/dark-elves", converted: true });

  // an out-of-date converted copy, as from before a catalog fix
  await page.evaluate(() => {
    const copy = JSON.parse(localStorage["tow-army-source-converted"]);
    copy.units.find((u) => u.name === "War Hydra").points = 999;
    localStorage["tow-army-source-converted"] = JSON.stringify(copy);
  });
  await page.reload();
  await expect(page.locator("body")).toContainText(/\b2400\s*pts/);
  const hydra = await page.evaluate(
    () =>
      JSON.parse(localStorage["tow-army-source-converted"]).units.find(
        (u) => u.name === "War Hydra",
      ).points,
  );
  expect(hydra).toBe(165);
});
