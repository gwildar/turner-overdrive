import { test, expect } from "@playwright/test";
import { failOnPageErrors } from "./helpers.js";

const MESSAGE = "The Green Knight's rule shows twice on Start of Turn.";

/** A stand-in for Cloudflare's Turnstile script: always a token */
const FAKE_TURNSTILE = `window.turnstile = {
  render: () => "w",
  getResponse: () => "tok",
  reset: () => {},
};`;

/**
 * Fake Turnstile, and answer /api/feedback with `reply`
 * @param {import("@playwright/test").Page} page
 * @param {{ status: number, body: object }} reply
 */
async function stub(page, reply) {
  /** @type {any[]} */
  const received = [];
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({ contentType: "text/javascript", body: FAKE_TURNSTILE }),
  );
  await page.route("**/api/feedback", async (route) => {
    received.push(route.request().postDataJSON());
    await route.fulfill({ status: reply.status, json: reply.body });
  });
  return received;
}

test("the footer link opens the feedback screen, and a message is sent", async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  const received = await stub(page, {
    status: 200,
    body: { ok: true, sent: true },
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Send feedback →" }).click();
  await expect(page).toHaveURL(/\/feedback$/);
  await page.fill("#feedback-message", MESSAGE);
  await page.fill("#feedback-email", "player@example.com");
  await page.click("#feedback-send");
  await expect(page.locator("#feedback-status")).toHaveText("Thanks, sent.");
  expect(received).toHaveLength(1);
  expect(received[0]).toMatchObject({
    message: MESSAGE,
    email: "player@example.com",
    turnstileToken: "tok",
    website: "",
  });
  await expect(page.locator("#feedback-message")).toHaveValue("");
  noErrors();
});

test("a refusal shows why and keeps the text", async ({ page }) => {
  await stub(page, {
    status: 400,
    body: { ok: false, error: "The spam check failed: please try again." },
  });
  await page.goto("/feedback");
  await page.fill("#feedback-message", MESSAGE);
  await page.click("#feedback-send");
  await expect(page.locator("#feedback-status")).toHaveText(
    "The spam check failed: please try again.",
  );
  await expect(page.locator("#feedback-message")).toHaveValue(MESSAGE);
});

test("offline, Send waits for the connection", async ({ page, context }) => {
  await stub(page, { status: 200, body: { ok: true, sent: true } });
  await page.goto("/feedback");
  await page.fill("#feedback-message", MESSAGE);
  await context.setOffline(true);
  await expect(page.locator("#feedback-send")).toHaveText("You're offline");
  await expect(page.locator("#feedback-send")).toBeDisabled();
  await context.setOffline(false);
  await expect(page.locator("#feedback-send")).toHaveText("Send");
  await expect(page.locator("#feedback-message")).toHaveValue(MESSAGE);
});
