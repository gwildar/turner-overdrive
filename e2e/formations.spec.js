import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, failOnPageErrors } from "./helpers.js";

test("Formations: width sets the Rank Bonus; casualties and Disrupted update the combat card", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "bretonnian-exiles.owb.json");

  // Formations screen: the Yeomen Guard (Horde) at the widest width keeping +3
  await page.goto("/unit-assignment");
  const yeomen = page.locator(".unit-drop-zone", { hasText: "Yeomen Guard" });
  await yeomen.getByRole("button", { name: /widest at best bonus/ }).click();
  await expect(
    page
      .locator(".unit-drop-zone", { hasText: "Yeomen Guard" })
      .locator("[data-formation-summary]"),
  ).toHaveText(/9 wide × 4 ranks · Rank Bonus \+3/);

  await startGameDirectly(page);
  await page.goto("/game/1/combat/choose-fight");
  const card = page
    .locator("main .bg-wh-card", { hasText: "Yeomen Guard" })
    .first();
  const cr = card.locator("[title^='Combat result']");
  const ld = card.locator("[title^='Leadership']");
  await expect(cr).toHaveText(/\+2.*\+5/); // Close Order, Standard; + ranks
  await expect(ld).toHaveText(/6.*9/); // Warband

  // two casualties at 9 wide: down to +2 ranks
  const more = card.getByRole("button", { name: "One more model lost" });
  await more.click();
  await more.click();
  await expect(cr).toHaveText(/\+2.*\+4/);
  await expect(ld).toHaveText(/6.*8/);

  // Disrupted: no Rank Bonus, so no change from the base values
  await card.getByRole("button", { name: "Disrupted" }).click();
  await expect(cr).toHaveText(/^CR\s*\+2$/);
  await expect(ld).toHaveText(/^Ld\s*6$/);
  noErrors();
});
