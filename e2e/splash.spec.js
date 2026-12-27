import { test, expect } from "@playwright/test";

test("the logo and name show while the app's code loads, then go", async ({
  page,
}) => {
  /** @type {() => void} */
  let load = () => {};
  const held = new Promise((resolve) => (load = () => resolve(undefined)));
  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const splash = page.locator("#splash");
  await expect(splash).toBeVisible();
  await expect(splash).toHaveText("Turner Overdrive");
  expect(
    await splash
      .locator("img")
      .evaluate(async (/** @type {HTMLImageElement} */ img) => {
        await img.decode();
        return img.naturalWidth;
      }),
  ).toBeGreaterThan(0);

  load();
  await expect(page.locator("#file-input")).toBeAttached();
  await expect(splash).toHaveCount(0);
});
