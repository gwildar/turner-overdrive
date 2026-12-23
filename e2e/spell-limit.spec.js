import { test, expect } from "@playwright/test";
import { importList, failOnPageErrors } from "./helpers.js";

test("at a Wizard's limit, the other spells are disabled and look it", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "bretonnian-exiles.owb.json");
  await page.goto("/spell-selection");

  // the list doesn't name the Wizard's lore: the screen asks
  await page.locator("[data-lore-pick]").first().click();
  const counter = page.locator(".spell-count").first();
  const id = await counter.getAttribute("data-unit-id");
  const limit = Number(await counter.getAttribute("data-limit"));
  const boxes = page.locator(`.spell-checkbox[data-unit-id="${id}"]`);
  const ticked = () =>
    page.locator(`.spell-checkbox[data-unit-id="${id}"]:checked`).count();

  for (let i = 0; (await ticked()) < limit; i++) {
    const box = boxes.nth(i);
    if (!(await box.isChecked())) await box.check();
  }
  await expect(counter).toHaveText(`${limit} / ${limit} spells`);

  const rest = page.locator(
    `label:has(.spell-checkbox[data-unit-id="${id}"]:not(:checked))`,
  );
  expect(await rest.count()).toBeGreaterThan(0);
  for (const row of await rest.all()) {
    await expect(row.locator("input")).toBeDisabled();
    // dimmed, not just a greyed box
    const opacity = await row.evaluate((el) =>
      Number(getComputedStyle(el).opacity),
    );
    expect(opacity).toBeLessThan(1);
    await expect(row).toHaveCSS("cursor", "not-allowed");
  }

  // untick one: the others are back
  await boxes.first().uncheck();
  for (const row of await rest.all())
    await expect(row.locator("input")).toBeEnabled();
  await expect(rest.first()).toHaveCSS("opacity", "1");
  noErrors();
});
