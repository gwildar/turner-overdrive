import { test, expect } from "@playwright/test";
import { importList, startGameDirectly, failOnPageErrors } from "./helpers.js";

test("the blast template tool: open, drag, read the hits", async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await importList(page, "bretonnian-exiles.owb.json");
  await startGameDirectly(page);
  await page.goto("/game/1/shooting/shoot");

  await page.click("header [data-blast-template]");
  const tool = page.getByRole("dialog", { name: "Blast Template" });
  await expect(tool).toBeVisible();
  const offset = tool.locator("#blast-offset");
  const results = tool.locator("#blast-results");
  await expect(offset).toHaveText("Centred");
  // 3" centred on 5×4 25 mm bases: 2 hit automatically
  await expect(results).toContainText(/\b2\s*Hit automatically/);

  // drag the template up and to the left
  const board = await tool.locator("#blast-board").boundingBox();
  const cx = board.x + board.width / 2;
  const cy = board.y + board.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - board.width * 0.22, cy - board.height * 0.2, {
    steps: 8,
  });
  await page.mouse.up();
  await expect(offset).toContainText("left");
  await expect(offset).toContainText("forward");

  // nudge back to the centre, then close
  await tool.getByRole("button", { name: "Centre on the unit" }).click();
  await expect(offset).toHaveText("Centred");
  await page.keyboard.press("Escape");
  await expect(tool).toHaveCount(0);
  noErrors();
});
