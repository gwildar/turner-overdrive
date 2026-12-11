# Feedback Box Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Players send feedback by email from a `/feedback` screen. A Worker
endpoint on the existing `turner-overdrive` Worker screens it, then mails it
to gwildar.

**Architecture:**

- **Shared rules:** one module of text rules (`src/feedback-rules.js`),
  used by both the app and the Worker.
- **Worker:** a script (`worker/index.js`) added to the static-assets
  Worker, with `run_worker_first` for `/api/*` only. It screens each
  message in order (rate limit, Turnstile, honeypot and timing, the text
  rules, a Workers AI label), then sends with the `send_email` binding's
  structured `send()`.
- **App:** a new screen in the app, with links to it from the footer and
  About.

**Tech Stack:** plain JS with JSDoc types, Vite, Vitest (jsdom for the app,
node for the Worker), Playwright, Cloudflare Workers (send_email, AI,
ratelimits), Turnstile.

**Spec:** `docs/superpowers/specs/2026-12-11-feedback-box-design.md`

## Global Constraints

- **Text limits:** a message is 10–2000 characters after trimming. No
  `http://`, `https://` or `www.`, and nothing like `<tag>`. An email, if
  given, matches `^[^\s@]+@[^\s@]+\.[^\s@]+$` and is under 254
  characters.
- **Copy, verbatim:**
  - Placeholder: "What's wrong, missing, or good?"
  - Email field: "Your email (optional, if you'd like a reply)"
  - Under Send: "Text only: links are removed." and "Sent to the
    developer by email. Checked for spam by Cloudflare, not stored."
  - Results: "Thanks, sent." / "Preview: not sent." / "You're offline"
    / "Links aren't allowed: please remove them"
  - Footer link: "Send feedback →"
- **Email:**
  - Subject: `[Turner Overdrive] Feedback`, or `[Turner Overdrive]
Feedback (probably junk)`.
  - From: `feedback@turner-overdrive.fun`.
  - To: the `FEEDBACK_TO` secret. Reply-To: the player's address.
- **Previews:** any host but `turner-overdrive.fun` runs every check but
  doesn't send.
- **gwildar's address never appears** in the repo, the page or a
  response.
- **The rate limit:** 5 per 60 s per IP (`CF-Connecting-IP`).
- **Turnstile test keys** (used off production): site key
  `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
- **The app stays offline-first.** The Turnstile script loads only on
  `/feedback`.
- **Dependencies at latest:**
  - `@cloudflare/workers-types` is the only new one.
  - No MIME library: the email is sent with the structured `send()`.
- **Commits** end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  `main` is protected: work on `feat/feedback-box`.

## Review Focus

1. **Doubled submits:** a double tap on Send, or a used-up Turnstile token
   after a refusal. Expected: one email; a refusal resets the widget
   before the next send.
2. **The Worker without its setup** (no `TURNSTILE_SECRET` or
   `FEEDBACK_TO` yet, e.g. the first deploy, or a preview without
   secrets). Expected: 503 "Feedback isn't set up yet." The static app is
   unaffected.
3. **Non-JSON, oversized, or wrong-method requests to `/api/feedback`**, and
   any other `/api/*` path. Expected: 400, 405 or 404 with no crash.
   Non-API paths are still served as assets.
4. **Workers AI failing or answering oddly.** Expected: the message is sent,
   labelled as genuine.
5. **Going offline with text typed.** Expected: Send disabled and reading
   "You're offline". The text is kept and works again when back online.

Each line's test is in the owning task below.

---

### Task 1: Shared text rules

**Files:**

- Create: `src/feedback-rules.js`
- Test: `src/test/feedback-rules.test.js`

**Interfaces:**

- Produces:
  - `MIN_LENGTH = 10`, `MAX_LENGTH = 2000`
  - `checkFeedback({ message: string, email?: string }) → string | null`
    (the refusal reason, or null if it's fine)

- [ ] **Step 1: Write the failing tests**

```js
import { describe, it, expect } from "vitest";
import { checkFeedback } from "../feedback-rules.js";

const ok = "The Green Knight's rule shows twice.";
describe("feedback text rules", () => {
  it("accepts plain text", () =>
    expect(checkFeedback({ message: ok })).toBeNull());
  it("refuses under 10 characters, after trimming", () =>
    expect(checkFeedback({ message: "  too short  " })).toBe(
      "Please write at least 10 characters.",
    ));
  it("refuses over 2000", () =>
    expect(checkFeedback({ message: "a".repeat(2001) })).toBe(
      "Please keep it under 2000 characters.",
    ));
  it.each([
    "see http://x.io please",
    "https://x.io is cool",
    "go to www.example.com now",
  ])("refuses a link: %s", (message) =>
    expect(checkFeedback({ message })).toBe(
      "Links aren't allowed: please remove them",
    ),
  );
  it("refuses HTML", () =>
    expect(checkFeedback({ message: "hello <b>there</b> friend" })).toBe(
      "Text only, please: no HTML.",
    ));
  it("refuses a bad email, accepts a good one or none", () => {
    expect(checkFeedback({ message: ok, email: "nope" })).toBe(
      "That email doesn't look right.",
    );
    expect(checkFeedback({ message: ok, email: "a@b.co" })).toBeNull();
    expect(checkFeedback({ message: ok, email: "" })).toBeNull();
  });
  it("refuses non-text input", () =>
    expect(checkFeedback({ message: /** @type {any} */ (42) })).toBe(
      "Please write at least 10 characters.",
    ));
});
```

- [ ] **Step 2: Run** `npx vitest run src/test/feedback-rules.test.js`.
      Expected: FAIL, because the module can't be found.
- [ ] **Step 3: Implement `checkFeedback`** in `src/feedback-rules.js`.
  - Check in the test order: length, links, HTML (`/<[a-z!/][^>]*>/i`),
    then email.
  - Anything that isn't a string counts as "".
  - Add `src/feedback-rules.js` to `tsconfig.json`'s include if
    `src/*.js` doesn't already cover it. It does, so this is a no-op.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(feedback): shared text rules`.

### Task 2: The Worker endpoint

**Files:**

- Create:
  - `worker/index.js`
  - `worker/feedback.test.js`
  - `tsconfig.worker.json`
- Modify:
  - `wrangler.jsonc`
  - `vite.config.js` (test include)
  - `eslint.config.js`
  - `package.json` (typecheck script; devDependency
    `@cloudflare/workers-types` at latest)

**Interfaces:**

- Consumes: `checkFeedback` (Task 1).
- Produces:
  - The handler: `export default { fetch(request, env) }`.
  - `POST /api/feedback` takes a JSON body `{ message, email?, version,
turnstileToken, website, openedAt }`. `website` is the honeypot;
    `openedAt` is in ms.
  - Responses (JSON):
    - `{ ok: true, sent: true }`
    - `{ ok: true, preview: true }`
    - `{ ok: false, error: string }`
  - Statuses: 400, 404, 405, 413, 429 and 503.
  - Env:
    - Bindings: `EMAIL` (send_email), `AI`, `FEEDBACK_LIMIT` (ratelimit),
      `ASSETS`.
    - Secrets: `TURNSTILE_SECRET`, `FEEDBACK_TO`.

- [ ] **Step 1: Config.**
  - `wrangler.jsonc` adds:
    - `"main": "worker/index.js"`
    - `assets.binding: "ASSETS"`
    - `assets.run_worker_first: ["/api/*"]`
    - `"send_email": [{ "name": "EMAIL" }]`
    - `"ai": { "binding": "AI" }`
    - `"ratelimits": [{ "name": "FEEDBACK_LIMIT", "namespace_id": "1001",
"simple": { "limit": 5, "period": 60 } }]`

    Give each a comment in the file's style. Say why the email binding
    is unrestricted: the address stays out of the repo, and Email
    Routing only delivers to verified destinations.

  - `tsconfig.worker.json` extends `./tsconfig.json`:
    - `lib: ["ES2022"]`
    - `types: ["@cloudflare/workers-types"]`
    - `noImplicitAny: false` for tests
    - include `worker/**/*.js` and `src/feedback-rules.js`
  - The `typecheck` script appends `&& tsc -p tsconfig.worker.json`.
  - Vitest `include` adds `"worker/**/*.test.js"`. The test file starts
    `// @vitest-environment node`.
  - eslint: `files: ["worker/**/*.js"]` gets
    `globals.serviceworker`.

- [ ] **Step 2: Write the failing tests** in `worker/feedback.test.js`.
      They use a `makeEnv(overrides)` helper with fakes:
  - `EMAIL.send = vi.fn(async () => ({ messageId: "m" }))`
  - `AI.run = vi.fn(async () => ({ response: "GENUINE" }))`
  - `FEEDBACK_LIMIT.limit = vi.fn(async () => ({ success: true }))`
  - `ASSETS.fetch = vi.fn(async () => new Response("asset"))`
  - `TURNSTILE_SECRET: "s"`, `FEEDBACK_TO: "me@x.test"`

  Siteverify is stubbed with `vi.stubGlobal("fetch", …)`, returning
  `{ success: true }`. A `post(body, { host = "turner-overdrive.fun",
ip = "1.2.3.4" })` helper builds the Request.

  The tests, each named:
  - "sends a good message": 200 `{ ok: true, sent: true }`. `EMAIL.send`
    is called with `from: "feedback@turner-overdrive.fun"`, `to:
"me@x.test"`, `replyTo: "p@x.test"` and subject
    `[Turner Overdrive] Feedback`. `text` contains the message and
    `Version: 5.28.0`.
  - "labels junk, still sends": AI says `SPAM`, so the subject is
    `[Turner Overdrive] Feedback (probably junk)`.
  - "counts an AI failure as genuine": `AI.run` rejects. The email is
    sent with the plain subject.
  - "previews check but don't send": host
    `x-turner-overdrive.y.workers.dev` gives `{ ok: true, preview: true }`,
    and `EMAIL.send` isn't called.
  - "rate limited": `limit` returns `success: false`, giving 429.
  - "Turnstile failure": siteverify returns `success: false`, giving 400.
    The test checks siteverify got `secret`, `response` and `remoteip`.
  - "honeypot filled, or sent under 3 s": 200 `{ ok: true, sent: true }`,
    and `EMAIL.send` isn't called. A fake success, so bots learn nothing.
  - "text rules": a link gives 400 "Links aren't allowed: please remove
    them". No AI call, no send.
  - "not set up": no `TURNSTILE_SECRET` gives 503 "Feedback isn't set up
    yet."
  - "bad requests":
    - invalid JSON gives 400
    - a body over 16 KB gives 413
    - GET `/api/feedback` gives 405
    - POST `/api/other` gives 404
  - "assets pass through": GET `/army` returns `ASSETS.fetch`'s
    response.
  - "never leaks the address": no response body contains `me@x.test`.

- [ ] **Step 3: Run** `npx vitest run worker/`. Expected: FAIL, because
      `worker/index.js` is missing.

- [ ] **Step 4: Implement `worker/index.js`.**
  - `fetch` routes `/api/feedback`. Other `/api/*` paths get 404, and
    everything else goes to `env.ASSETS.fetch(request)`.
  - The steps, in order:
    1. method and size
    2. set up (both secrets present)
    3. rate limit (`env.FEEDBACK_LIMIT.limit({ key: ip })`)
    4. JSON parse
    5. Turnstile
    6. honeypot and timing (`Date.now() - openedAt < 3000`, or
       `openedAt` not a number)
    7. `checkFeedback`
    8. AI label
    9. preview check (`new URL(request.url).hostname !==
"turner-overdrive.fun"`)
    10. `env.EMAIL.send({ from, to, replyTo?, subject, text })`
  - Turnstile posts form data to
    `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
  - AI: `env.AI.run("@cf/meta/llama-3.2-3b-instruct", { messages })`.
    The system prompt asks for one word: GENUINE, SPAM or ABUSE, judging
    whether this is feedback about a tabletop-game companion app. The
    verdict is junk when `/spam|abuse/i` matches the response. A thrown
    error or a timeout over 5 s counts as GENUINE. If that model ID has
    been retired, pick the current smallest Llama instruct model and
    record the ruling.
  - The email `text` is the message, then a blank line, then `Version:`,
    `Reply to:` (or "none") and `Check:`, the verdict.

- [ ] **Step 5: Run** `npx vitest run worker/`, then `npm run typecheck`
      and `npm run lint`. Expected: all pass.

- [ ] **Step 6: Commit** `feat(feedback): Worker endpoint that screens and
emails feedback`.

### Task 3: The feedback screen

**Files:**

- Create:
  - `src/screens/feedback.js`
  - `src/test/screens/feedback.test.js`
- Modify: `src/main.js` (route `/feedback`)

**Interfaces:**

- Consumes: `checkFeedback`, `MAX_LENGTH` (Task 1); the endpoint
  contract (Task 2).
- Produces:
  - `renderFeedbackScreen()`
  - element ids `#feedback-message`, `#feedback-email`,
    `#feedback-website` (hidden honeypot), `#feedback-count`,
    `#feedback-send`, `#feedback-status`, `#turnstile-box`, `#back-btn`
  - `turnstileSiteKey(hostname) → string`

- [ ] **Step 1: Write the failing tests.** In jsdom:
  - `window.turnstile` is stubbed as `{ render: vi.fn(() => "w1"),
getResponse: vi.fn(() => "tok"), reset: vi.fn() }`.
  - `fetch` is stubbed.

  The tests:
  - "renders the copy": the placeholder, the email label, both lines
    under Send, and `#feedback-count` reading `0 / 2000`.
  - "counts as you type": an input event with 12 characters shows
    `12 / 2000`.
  - "checks the rules before sending": a link shows the reason in
    `#feedback-status`, and `fetch` isn't called.
  - "sends": fetch gets `/api/feedback` with `{ message, email, version,
turnstileToken: "tok", website: "", openedAt }`. On `{ ok: true,
sent: true }`, the status is "Thanks, sent." and the textarea is
    cleared.
  - "preview": `{ ok: true, preview: true }` shows "Preview: not sent."
  - "a refusal keeps the text and resets Turnstile": 400 `{ ok: false,
error: "X" }` shows "X", the text is kept, and `turnstile.reset` is
    called.
  - "a failed request keeps the text": fetch rejects and shows "Couldn't
    send: check your connection and try again."
  - "one send at a time": two clicks make one fetch.
  - "offline": with `navigator.onLine` false, Send is disabled and reads
    "You're offline". An `online` event enables it again.
  - "Back": `history.back()` when `history.length > 1`, otherwise
    `navigate("/")`.
  - "site key": `turnstileSiteKey("localhost")` is the test key. For
    `"turner-overdrive.fun"` and `"x-turner-overdrive.y.workers.dev"` it
    is `TURNSTILE_SITE_KEY`.

- [ ] **Step 2: Run** `npx vitest run src/test/screens/feedback.test.js`.
      Expected: FAIL, because the module is missing.

- [ ] **Step 3: Implement it.**
  - **`TURNSTILE_SITE_KEY`:** a constant in `src/screens/feedback.js`.
    It's public, so it can live in code. Until gwildar provides it
    (Task 6), it holds the test key, with a comment saying Task 6 sets
    it.
  - **Loading Turnstile:** append
    `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit">`
    once, with no `integrity` attribute: Cloudflare updates `api.js` in
    place and says not to pin it, so SRI would break the widget. When
    `window.turnstile` exists, call
    `turnstile.render("#turnstile-box", { sitekey, theme: "dark" })`.
  - **Layout:** the screen uses the About screen's layout and header
    style.
  - **Route:** `.on("/feedback", () => renderFeedbackScreen())`.

- [ ] **Step 4: Run** the tests, then `npm run typecheck` and `npm run
lint`. Expected: pass.

- [ ] **Step 5: Commit** `feat(feedback): the feedback screen`.

### Task 4: Links to it

**Files:**

- Modify:
  - `src/screens/_app.js` (`addReportLink`)
  - `src/screens/about.js` ("Feedback & bugs")
- Modify tests:
  - `src/test/screens/report-issue.test.js`
  - `src/test/screens/library.test.js` (the "Report an issue" assertion)

- [ ] **Step 1: Change the tests first.**
  - The footer reads "Send feedback →", is `a[href="/feedback"]`, and a
    click calls `navigate("/feedback")` (preventDefault).
  - The footer isn't added on a screen that already has
    `a[href="/feedback"]` (About, Feedback).
  - About has a "Send feedback →" link to `/feedback`, and keeps the
    GitHub issues link with the copy "Have a GitHub account? Open an
    issue." That replaces "no account needed to report".
- [ ] **Step 2: Run** those tests. Expected: FAIL.
- [ ] **Step 3: Implement.** About's link gets the same click handler,
      so the move stays in-app with no page reload.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(feedback): footer and About link to the
feedback screen`.

### Task 5: e2e

**Files:**

- Create: `e2e/feedback.spec.js`

- [ ] **Step 1: Write the spec.**
  - Stub `https://challenges.cloudflare.com/**` with a script that
    defines `window.turnstile` (`render` returns "w", `getResponse`
    returns "tok", `reset` is a no-op).
  - Stub `/api/feedback` with `page.route`.
  - The tests:
    - From `/`, the footer's "Send feedback →" opens `/feedback`. Type a
      message, wait past 3 s (`page.clock` or a real wait), Send, and
      see "Thanks, sent.". The stub received the message.
    - A stubbed 400 `{ ok: false, error: "Links aren't allowed: please
remove them" }` shows that text, and the textarea keeps its text.
    - `context.setOffline(true)` makes the button read "You're offline".
  - Use `failOnPageErrors`.
- [ ] **Step 2: Run** `npx playwright test`. Expected: the whole suite
      passes. This is an integration check over units already tested.
- [ ] **Step 3: Commit** `test(e2e): feedback screen`.

### Task 6: gwildar's setup, then live key and smoke test

This needs gwildar. Ask once, with the exact steps, and wait.

1. **Email Routing:** on for turner-overdrive.fun, with gwildar's
   address verified as a destination.
2. **Turnstile:** in the dashboard, Turnstile → Add widget.
   - Hostnames: `turner-overdrive.fun` and gwildar's workers.dev
     subdomain (`gwilymjohnston.workers.dev`).
   - Mode: Managed.
   - Gives a site key and a secret key.
3. **The secrets,** from the repo:
   `npx wrangler secret put TURNSTILE_SECRET` and
   `npx wrangler secret put FEEDBACK_TO`.
4. **A Gmail filter:** subject contains "(probably junk)" → Skip Inbox,
   apply a label.

Then:

- [ ] Put the site key in `TURNSTILE_SITE_KEY`, update the site-key
      test, and commit `feat(feedback): live Turnstile site key`.
- [ ] Push, open the PR, and on its Workers preview send a test. Expect
      "Preview: not sent." If the preview answers 503, the secrets don't
      reach previews. Ledger it, and add `wrangler secret put … --env` or
      the preview-secrets step that the docs then give.
- [ ] After merge (no release unless asked), send one real message on
      turner-overdrive.fun and confirm it reached gwildar's inbox.
