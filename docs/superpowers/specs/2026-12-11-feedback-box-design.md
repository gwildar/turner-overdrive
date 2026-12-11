# Feedback box: feedback by email, without GitHub

## Intent

Today the only way to send feedback is a GitHub issue: the "Report an
issue or missing rules →" link at the foot of every screen, and About's
"Feedback & bugs" section. Most players don't have a GitHub account.
gwildar wants feedback from them, in their inbox, without a public form
that fills up with spam.

## Goals

1. A feedback screen in the app: a text box, an optional reply address,
   Send.
2. The message reaches gwildar by email, privately.
3. Spam is stopped or labelled before it reaches the inbox.
4. Nothing typed is lost to a refusal or a dropped connection.

## Non-goals

- Attachments, army lists, screenshots: text only.
- Storing feedback anywhere (no database, no queue). The email is the
  record.
- Public GitHub issues from the box. People with an account keep the
  GitHub link on About.
- Replying from the app. gwildar replies from their mail client.

## Anti-goals

- **A public endpoint that bots can use.** Every request must pass
  Turnstile.
- **Losing real feedback to a spam guess.** The content check labels a
  message; it never drops it.
- **Feedback that runs the issue automation.** Nothing is filed on
  GitHub, so it can't.
- **Exposing gwildar's address.** It's never in the page or the
  response. The Worker can only send to verified Email Routing
  destinations.

## Approaches

- **Where the endpoint runs:**
  - _Chosen:_ the existing `turner-overdrive` Worker, as `POST
/api/feedback`. It's same-origin, needs no new deploy, and PR
    previews get it too.
  - _Not chosen:_ a separate Worker. That means a second deploy and a
    cross-origin call, for one route.
- **Where feedback lands:**
  - _Chosen:_ email to gwildar, via Cloudflare's `send_email` binding.
    It's private, a player can leave a reply address, and gwildar
    decides what becomes an issue.
  - _Not chosen:_ public GitHub issues filed by a bot (players' words
    would be public in a public repo), and a private feedback repo (one
    more repo to watch).

## Design

### The app

- **`/feedback`**, a new screen:
  - a textarea, "What's wrong, missing, or good?", with a live
    `0 / 2000` count
  - an optional email field, "Your email (optional, if you'd like a
    reply)"
  - a Send button, and the line "Text only: links are removed."
  - under it, the privacy line: "Sent to the developer by email.
    Checked for spam by Cloudflare, not stored."
  - Back returns to the previous screen (history back). With no
    history, it goes to `/`.
- **The footer link** on every screen (`addReportLink` in
  `src/screens/_app.js`) becomes "Send feedback →", linking to
  `/feedback`. As today on About, it's left off any screen that already
  links to `/feedback` (About and the feedback screen). The two tests
  that assert "Report an issue" (`report-issue.test.js`,
  `library.test.js`) change with it.
- **About's "Feedback & bugs"** gets a "Send feedback →" link to
  `/feedback`, and keeps the GitHub issues link for people with an
  account. Fix its copy: "no account needed to report" isn't true of
  GitHub.
- **What's sent:** `{ message, email, version, turnstileToken,
honeypot, elapsedMs }`. `version` is `package.json`'s version, added
  by the app.
- **After Send:**
  - success: "Thanks, sent." The form clears.
  - preview: "Preview: not sent."
  - refused (validation) or failed: the reason is shown and the text
    stays in the box.
  - offline (`navigator.onLine` false): Send is disabled and reads
    "You're offline". The text stays. Nothing queues.
- **The text rules run in the app too**, before Send, from one module
  that the app and the Worker share (`src/feedback-rules.js`). A player
  fixing a link doesn't spend a Turnstile token or a rate-limit attempt.
  After any refusal from the Worker, the app resets the widget for a
  fresh token, because tokens are single-use. _(Builder call.)_
- **Turnstile** is loaded only on `/feedback`, from
  `challenges.cloudflare.com`, so the rest of the app stays offline-first
  and doesn't load a third-party script. The site key is public and goes
  in the page.

### The Worker (`POST /api/feedback`)

Screening runs in this order. Each step that refuses returns 400, or
429 for the rate limit, with a short reason the app shows.

1. **Rate limit:** Workers rate-limit binding, keyed on the client IP,
   5 requests per 60 seconds. _(Builder call: the binding only allows a
   10 or 60 second period, and a longer window would need storage.
   Turnstile does the heavy lifting.)_
2. **Turnstile:** verify the token with Siteverify using the secret key.
   A failure is refused.
3. **Honeypot and timing:** a hidden field must be empty, and at least
   3 seconds must have passed since the screen opened (`elapsedMs`, measured by the app: a device clock may be wrong).
   Either failing gets a fake success (200, "Thanks, sent.") and sends
   nothing, so bots learn nothing.
4. **Text rules:**
   - `message` is 10–2000 characters after trimming.
   - No `http://`, `https://`, `www.`, or anything that looks like
     `<tag>`. The app's "links are removed" line is a promise, but the
     Worker refuses rather than editing, and says why ("Links aren't
     allowed: please remove them").
   - `email`, if given, must look like an address and be under 254
     characters.
5. **Content check:** Workers AI with a small text model, asked whether
   the message is genuine feedback about the app, spam, or abuse. If the
   check itself fails or times out, the message counts as genuine.
6. **Send:** via the `send_email` binding.
   - From: `feedback@turner-overdrive.fun`.
   - To: the verified destination (a Worker variable, not in the repo's
     code).
   - Reply-To: the player's address, if given.
   - Subject: `[Turner Overdrive] Feedback`, or `[Turner Overdrive]
Feedback (probably junk)` when the content check says spam or
     abuse.
   - Body: the message, then the app version, the reply address and the
     check's verdict.
   - Plain text only.

**On previews** (any host but `turner-overdrive.fun`), steps 1–5 run
and step 6 is skipped. The response says "Preview: not sent."

**Turnstile keys** _(builder calls)_:

- On turner-overdrive.fun and previews, the real site key. The widget's
  hostnames are `turner-overdrive.fun` and the workers.dev subdomain,
  which covers every preview branch's hostname.
- Anywhere else (localhost: `vite dev`, and e2e's `vite preview`),
  Turnstile's always-pass test site key. The app chooses by hostname.
- E2E has no Worker. It stubs `POST /api/feedback` with `page.route`
  and checks the screen's states: sent, refused with the text kept, and
  offline.
- Previews: the first preview after the secrets are set confirms they
  reach preview versions. If they don't, set them for previews too, and
  the setup list says how.

**Wiring (`wrangler.jsonc`):**

- `main`: the Worker script.
- `assets.run_worker_first: ["/api/*"]`. Everything else is still served
  straight from `dist/`.
- Bindings: `send_email` (unrestricted, so the address isn't in the
  repo; Email Routing only delivers to verified destinations, and
  gwildar's is the only one), `ai`, and a rate limiter.
- The email is sent with the binding's structured send (from, to,
  subject, text) if available, otherwise as a hand-built plain-text
  MIME message. No MIME dependency. _(Builder call.)_
- **Code and checks:** the Worker lives in `worker/index.js`, with its
  tests in `worker/*.test.js`. `tsconfig.json` and the Vitest and eslint
  configs include `worker/`, with `@cloudflare/workers-types` for its
  globals, so the required `test` check covers it. _(Builder call.)_
- Secrets: `TURNSTILE_SECRET`. The destination address goes in a secret
  too, so it isn't in the public repo.

### gwildar's setup (once)

1. Email Routing on for turner-overdrive.fun, with gwildar's address
   verified as a destination.
2. A Turnstile widget for turner-overdrive.fun and the preview
   hostnames, giving a site key (in code) and a secret key (a Worker
   secret).
3. A Gmail filter: subject contains "(probably junk)" → skip the inbox,
   apply a label.

The plan lists these as steps for gwildar, with the exact dashboard
paths.

## Constraints

- The project is plain JS with JSDoc types, Vite, Vitest/jsdom and
  Playwright, and keeps dependencies current. The Worker is plain JS
  too, with its own tests (Vitest, with the bindings faked).
- `main` is protected: a PR, and the test, e2e, rules and Workers Builds
  checks.
- The app must keep working offline. Only `/feedback` needs the network.
- The privacy rule: gwildar's address never appears in the repo or the
  page.

## Left to the builder

- The exact Workers AI model and prompt (small and cheap; one-word
  verdict).
- Whether the Worker's tests use `@cloudflare/vitest-pool-workers` or
  plain Vitest with hand-made fakes.
- The Turnstile widget's look (managed mode, the app's dark theme).
- How the email body is laid out.
