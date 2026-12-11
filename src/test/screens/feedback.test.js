import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { find } from "../../dom.js";
import { getApp } from "../helpers.js";
import * as Nav from "../../navigate.js";
import { version } from "../../../package.json";
import {
  renderFeedbackScreen,
  turnstileSiteKey,
  TURNSTILE_SITE_KEY,
} from "../../screens/feedback.js";

const MESSAGE = "The Green Knight's rule shows twice.";
const settle = () => new Promise((r) => setTimeout(r, 0));

/** @type {any} */
let turnstile;
/** @type {any} */
let fetchMock;

/** @param {any} body @param {number} [status] */
const answer = (body, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));

const el = (/** @type {string} */ sel) =>
  /** @type {any} */ (find(getApp(), sel));

function type(text = MESSAGE) {
  const box = el("#feedback-message");
  box.value = text;
  box.dispatchEvent(new Event("input"));
}

beforeEach(() => {
  turnstile = {
    render: vi.fn(() => "w1"),
    getResponse: vi.fn(() => "tok"),
    reset: vi.fn(),
  };
  vi.stubGlobal("turnstile", turnstile);
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Feedback screen", () => {
  it("renders the copy", () => {
    renderFeedbackScreen();
    const text = getApp().textContent;
    expect(el("#feedback-message").placeholder).toBe(
      "What's wrong, missing, or good?",
    );
    expect(text).toContain("Your email (optional, if you'd like a reply)");
    expect(text).toContain("Text only: no links.");
    expect(text).toContain(
      "Sent to the developer by email. Checked for spam by Cloudflare, not stored.",
    );
    expect(el("#feedback-count").textContent).toBe("0 / 2000");
    expect(el("#feedback-website").closest("[hidden], .hidden")).toBeTruthy();
    expect(turnstile.render).toHaveBeenCalledWith(
      "#turnstile-box",
      expect.objectContaining({ sitekey: turnstileSiteKey(location.hostname) }),
    );
  });

  it("counts as you type", () => {
    renderFeedbackScreen();
    type("twelve chars");
    expect(el("#feedback-count").textContent).toBe("12 / 2000");
  });

  it("checks the rules before sending", async () => {
    renderFeedbackScreen();
    type("look at https://x.io please");
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe(
      "Links aren't allowed: please remove them.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends", async () => {
    renderFeedbackScreen();
    type();
    el("#feedback-email").value = "p@x.test";
    answer({ ok: true, sent: true });
    el("#feedback-send").click();
    await settle();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/feedback");
    expect(init.method).toBe("POST");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      message: MESSAGE,
      email: "p@x.test",
      version,
      turnstileToken: "tok",
      website: "",
    });
    // the time it measured itself: the device's clock may be wrong
    expect(body.openedAt).toBeUndefined();
    expect(body.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(el("#feedback-status").textContent).toBe("Thanks, sent.");
    expect(el("#feedback-message").value).toBe("");
  });

  it("preview", async () => {
    renderFeedbackScreen();
    type();
    answer({ ok: true, preview: true });
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe("Preview: not sent.");
  });

  it("a refusal keeps the text and resets Turnstile", async () => {
    renderFeedbackScreen();
    type();
    answer({ ok: false, error: "X" }, 400);
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe("X");
    expect(el("#feedback-message").value).toBe(MESSAGE);
    expect(turnstile.reset).toHaveBeenCalledWith("w1");
  });

  it("a failed request keeps the text", async () => {
    renderFeedbackScreen();
    type();
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe(
      "Couldn't send: check your connection and try again.",
    );
    expect(el("#feedback-message").value).toBe(MESSAGE);
    expect(turnstile.reset).toHaveBeenCalled();
  });

  it("without a Turnstile token yet, asks to wait", async () => {
    turnstile.getResponse.mockReturnValue(undefined);
    renderFeedbackScreen();
    type();
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe(
      "One moment: the spam check is still loading.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("when Turnstile can't load, says so, and tries again when back online", () => {
    vi.stubGlobal("turnstile", undefined);
    renderFeedbackScreen();
    const src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    const script = document.querySelector(`script[src="${src}"]`);
    expect(script).toBeTruthy();
    script?.dispatchEvent(new Event("error"));
    expect(el("#feedback-status").textContent).toBe(
      "The spam check couldn't load: check your connection or content blocker.",
    );
    expect(document.querySelector(`script[src="${src}"]`)).toBeNull();
    window.dispatchEvent(new Event("online"));
    expect(document.querySelector(`script[src="${src}"]`)).toBeTruthy();
    document.querySelector(`script[src="${src}"]`)?.remove();
  });

  it("a widget error says so too, and Send keeps saying so", async () => {
    turnstile.getResponse.mockReturnValue(undefined);
    renderFeedbackScreen();
    const opts = turnstile.render.mock.calls[0][1];
    opts["error-callback"]();
    const why =
      "The spam check couldn't load: check your connection or content blocker.";
    expect(el("#feedback-status").textContent).toBe(why);
    type();
    el("#feedback-send").click();
    await settle();
    expect(el("#feedback-status").textContent).toBe(why);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("one send at a time", async () => {
    renderFeedbackScreen();
    type();
    answer({ ok: true, sent: true });
    el("#feedback-send").click();
    el("#feedback-send").click();
    await settle();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("offline", () => {
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderFeedbackScreen();
    expect(el("#feedback-send").disabled).toBe(true);
    expect(el("#feedback-send").textContent.trim()).toBe("You're offline");
    online.mockReturnValue(true);
    window.dispatchEvent(new Event("online"));
    expect(el("#feedback-send").disabled).toBe(false);
    expect(el("#feedback-send").textContent.trim()).toBe("Send");
  });

  it("Back goes back, or to / with no history", () => {
    const back = vi.spyOn(history, "back").mockImplementation(() => {});
    vi.spyOn(Nav, "navigate").mockImplementation(() => {});
    const length = vi.spyOn(history, "length", "get").mockReturnValue(3);
    renderFeedbackScreen();
    el("#back-btn").click();
    expect(back).toHaveBeenCalled();
    length.mockReturnValue(1);
    el("#back-btn").click();
    expect(Nav.navigate).toHaveBeenCalledWith("/");
  });

  it("site key", () => {
    expect(turnstileSiteKey("localhost")).toBe("1x00000000000000000000AA");
    expect(TURNSTILE_SITE_KEY).toBe("0x4AAAAAAGq1-47XvyJP3ORV");
    expect(turnstileSiteKey("turner-overdrive.fun")).toBe(TURNSTILE_SITE_KEY);
    expect(turnstileSiteKey("x-turner-overdrive.y.workers.dev")).toBe(
      TURNSTILE_SITE_KEY,
    );
  });
});
