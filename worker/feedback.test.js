import { describe, it, expect, vi, afterEach } from "vitest";
import worker from "./index.js";

const MESSAGE = "The Green Knight's rule shows twice on Start of Turn.";

/**
 * Fake bindings and secrets, as the Worker gets them
 * @returns {any}
 */
function makeEnv(overrides = {}) {
  return {
    EMAIL: { send: vi.fn(async () => ({ messageId: "m" })) },
    AI: { run: vi.fn(async () => ({ response: "GENUINE" })) },
    FEEDBACK_LIMIT: { limit: vi.fn(async () => ({ success: true })) },
    ASSETS: { fetch: vi.fn(async () => new Response("asset")) },
    TURNSTILE_SECRET: "s",
    FEEDBACK_TO: "me@x.test",
    ...overrides,
  };
}

const goodBody = () => ({
  message: MESSAGE,
  email: "p@x.test",
  version: "5.28.0",
  turnstileToken: "tok",
  website: "",
  elapsedMs: 10_000,
});

/**
 * @param {any} body
 * @param {{ host?: string, ip?: string, path?: string, method?: string }} [opts]
 */
function post(body, opts = {}) {
  const {
    host = "turner-overdrive.fun",
    ip = "1.2.3.4",
    path = "/api/feedback",
    method = "POST",
  } = opts;
  return new Request(`https://${host}${path}`, {
    method,
    headers: { "CF-Connecting-IP": ip, "Content-Type": "application/json" },
    body:
      method === "GET"
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });
}

/** Siteverify answers this */
function turnstile(success = true) {
  const siteverify = vi.fn(async () => Response.json({ success }));
  vi.stubGlobal("fetch", siteverify);
  return siteverify;
}

/**
 * The email the Worker sent
 * @param {any} env
 * @returns {any}
 */
const sent = (env) => env.EMAIL.send.mock.calls[0][0];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/feedback", () => {
  it("sends a good message", async () => {
    turnstile();
    const env = makeEnv();
    const res = await worker.fetch(post(goodBody()), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, sent: true });
    expect(env.EMAIL.send).toHaveBeenCalledOnce();
    const mail = sent(env);
    expect(mail).toMatchObject({
      from: "feedback@turner-overdrive.fun",
      to: "me@x.test",
      replyTo: "p@x.test",
      subject: "[Turner Overdrive] Feedback",
    });
    expect(mail.text).toContain(MESSAGE);
    expect(mail.text).toContain("Version: 5.28.0");
  });

  it("with no reply address, has no Reply-To", async () => {
    turnstile();
    const env = makeEnv();
    await worker.fetch(post({ ...goodBody(), email: "" }), env);
    expect(sent(env).replyTo).toBeUndefined();
  });

  it("labels junk, still sends", async () => {
    turnstile();
    const env = makeEnv({
      AI: { run: vi.fn(async () => ({ response: "SPAM" })) },
    });
    await worker.fetch(post(goodBody()), env);
    expect(sent(env).subject).toBe(
      "[Turner Overdrive] Feedback (probably junk)",
    );
  });

  it.each([
    ["GENUINE, not spam", "[Turner Overdrive] Feedback"],
    ["Genuine (no abuse here)", "[Turner Overdrive] Feedback"],
    ["I think this might be spam?", "[Turner Overdrive] Feedback"],
    ["Spam.", "[Turner Overdrive] Feedback (probably junk)"],
    [" ABUSE", "[Turner Overdrive] Feedback (probably junk)"],
  ])("only the answer's first word counts: %s", async (response, subject) => {
    turnstile();
    const env = makeEnv({ AI: { run: vi.fn(async () => ({ response })) } });
    await worker.fetch(post(goodBody()), env);
    expect(sent(env).subject).toBe(subject);
  });

  it("asks only whether it's advertising or abuse: tests and off-topic messages are fine", async () => {
    turnstile();
    const env = makeEnv();
    await worker.fetch(post(goodBody()), env);
    const [, input] = env.AI.run.mock.calls[0];
    const system = input.messages[0].content;
    expect(system).not.toMatch(/unrelated/i);
    expect(system).toMatch(/test/i);
    expect(system).toMatch(/otherwise.*OK/i);
  });

  it("counts an AI failure as genuine", async () => {
    turnstile();
    const env = makeEnv({
      AI: {
        run: vi.fn(async () => {
          throw new Error("down");
        }),
      },
    });
    const res = await worker.fetch(post(goodBody()), env);
    expect(res.status).toBe(200);
    expect(sent(env).subject).toBe("[Turner Overdrive] Feedback");
  });

  it("previews check but don't send", async () => {
    turnstile();
    const env = makeEnv();
    const res = await worker.fetch(
      post(goodBody(), { host: "x-turner-overdrive.y.workers.dev" }),
      env,
    );
    expect(await res.json()).toEqual({ ok: true, preview: true });
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it("rate limited", async () => {
    turnstile();
    const env = makeEnv({
      FEEDBACK_LIMIT: { limit: vi.fn(async () => ({ success: false })) },
    });
    const res = await worker.fetch(post(goodBody()), env);
    expect(res.status).toBe(429);
    expect(env.FEEDBACK_LIMIT.limit).toHaveBeenCalledWith({ key: "1.2.3.4" });
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it("Turnstile failure", async () => {
    const siteverify = turnstile(false);
    const env = makeEnv();
    const res = await worker.fetch(post(goodBody()), env);
    expect(res.status).toBe(400);
    const [url, init] = /** @type {any} */ (siteverify.mock.calls[0]);
    expect(url).toBe(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    );
    const form = /** @type {FormData} */ (init.body);
    expect(form.get("secret")).toBe("s");
    expect(form.get("response")).toBe("tok");
    expect(form.get("remoteip")).toBe("1.2.3.4");
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it.each([
    ["the honeypot is filled", { website: "spam.example" }],
    ["it's sent under 3 s", { elapsedMs: 500 }],
    ["elapsedMs isn't a number", { elapsedMs: "soon" }],
    // the device's clock doesn't matter: the app measures the time itself
    [
      "the old field, openedAt, is all it sends",
      { elapsedMs: undefined, openedAt: Date.now() - 60_000 },
    ],
  ])("a fake success when %s", async (_why, change) => {
    turnstile();
    const env = makeEnv();
    const res = await worker.fetch(post({ ...goodBody(), ...change }), env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, sent: true });
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it("text rules", async () => {
    turnstile();
    const env = makeEnv();
    const res = await worker.fetch(
      post({ ...goodBody(), message: "go to https://spam.example now" }),
      env,
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      ok: false,
      error: "Links aren't allowed: please remove them.",
    });
    expect(env.AI.run).not.toHaveBeenCalled();
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it("previews need only the Turnstile secret: they never send", async () => {
    turnstile();
    const res = await worker.fetch(
      post(goodBody(), { host: "x-turner-overdrive.y.workers.dev" }),
      makeEnv({ FEEDBACK_TO: undefined }),
    );
    expect(await res.json()).toEqual({ ok: true, preview: true });
  });

  it.each([
    ["a binding is missing", { FEEDBACK_LIMIT: undefined }],
    [
      "the email fails",
      {
        EMAIL: {
          send: vi.fn(async () => {
            throw new Error("quota");
          }),
        },
      },
    ],
  ])("a readable error, not a crash, when %s", async (_why, change) => {
    turnstile();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await worker.fetch(post(goodBody()), makeEnv(change));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      ok: false,
      error: "Couldn't send: please try again later.",
    });
  });

  it("not set up", async () => {
    turnstile();
    for (const missing of ["TURNSTILE_SECRET", "FEEDBACK_TO"]) {
      const res = await worker.fetch(
        post(goodBody()),
        makeEnv({ [missing]: undefined }),
      );
      expect(res.status).toBe(503);
      expect((await res.json()).error).toBe("Feedback isn't set up yet.");
    }
  });

  it("bad requests", async () => {
    turnstile();
    const env = makeEnv();
    expect((await worker.fetch(post("{not json"), env)).status).toBe(400);
    expect((await worker.fetch(post("[1,2]"), env)).status).toBe(400);
    expect((await worker.fetch(post("x".repeat(17 * 1024)), env)).status).toBe(
      413,
    );
    expect(
      (await worker.fetch(post(null, { method: "GET" }), env)).status,
    ).toBe(405);
    expect(
      (await worker.fetch(post(goodBody(), { path: "/api/other" }), env))
        .status,
    ).toBe(404);
    expect(env.EMAIL.send).not.toHaveBeenCalled();
  });

  it("never leaks the address", async () => {
    turnstile();
    const env = makeEnv();
    const bodies = await Promise.all(
      [
        post(goodBody()),
        post({ ...goodBody(), message: "short" }),
        post(goodBody(), { host: "p.workers.dev" }),
      ].map(async (r) => (await worker.fetch(r, env)).text()),
    );
    for (const b of bodies) expect(b).not.toContain("me@x.test");
  });
});

describe("everything else", () => {
  it("assets pass through", async () => {
    const env = makeEnv();
    const res = await worker.fetch(
      new Request("https://turner-overdrive.fun/army"),
      env,
    );
    expect(await res.text()).toBe("asset");
  });
});
