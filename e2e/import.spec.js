import { test, expect } from "@playwright/test";
import { importList, failOnPageErrors } from "./helpers.js";

test.describe("importing an army list", () => {
  test("an Old World Builder list", async ({ page }) => {
    const noErrors = failOnPageErrors(page);
    await importList(page, "bretonnian-exiles.owb.json");
    await expect(page.locator("body")).toContainText("Bretonnian Exiles");
    await expect(page.locator("body")).toContainText("Knights of the Realm");
    noErrors();
  });

  test("a Battle Builder list, with its composition's costs", async ({
    page,
  }) => {
    const noErrors = failOnPageErrors(page);
    await importList(page, "dark-elves-monster-mash.bb.json");
    // Renegade costs: War Hydras 165, Kharibdyss 145 → 2400 in all
    await expect(page.locator("body")).toContainText(/\b2400\s*pts/);
    await expect(page.locator("body")).toContainText("War Hydra");
    noErrors();
  });

  test("a file that isn't an army list says so", async ({ page }) => {
    await page.goto("/");
    await page.setInputFiles("#file-input", {
      name: "notes.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"hello": "world"}'),
    });
    await expect(page.locator("#upload-error")).toContainText(
      "Unrecognised army list format",
    );
  });
});
