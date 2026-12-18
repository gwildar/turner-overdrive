# Crawl from the Site's Index Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The rules crawl fetches every entry in tow.whfb.app's own index that the snapshot lacks, and says which it couldn't get.

**Architecture:** The index-handling logic (finding the index in a script's text, what's missing, where a page is saved) goes in a new pure module, tested without the network. The crawl script gains Phase 5, which fetches the homepage's scripts, uses that module, fetches the missing entries and reports, plus an `--index-only` flag.

**Tech Stack:** Node ESM scripts (`.mjs`, JSDoc types checked by `tsconfig.scripts.json`), vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-crawl-from-site-index-design.md`

## Global Constraints

- Requests at the crawl's existing rate: `DELAY_MS` (1 s) between fetches, through `getWithRetry`.
- Fewer than 1,000 index pairs found: fail with a message saying the index wasn't found; write nothing.
- Never overwrite an existing raw file.
- Nothing from `~/tow-rules` is committed or copied into the repo; test fixtures are made-up ids and paths.

## Review Focus

- An index path with one part (`/faq`): saved to `raw/faq.json`, not `raw/faq/.json`. Test in Task 1.
- A slug longer than the file-name limit: saved through the crawl's `slugFilename`, as other pages are. Test in Task 1.
- A script whose id-to-path pairs are not the index (a small route map): never picked over the index; the one with the most pairs wins. Test in Task 1.
- An index entry that has no data page (fetch 404s): reported as missing with its reason, the crawl carries on. Covered by Task 2's run.
- An entry already in the snapshot inside another page (a unit on an army page): counted as had, by its id, not fetched again. Test in Task 1.

---

### Task 1: The site-index module

**Files:**

- Create: `scripts/crawl/site-index.mjs`
- Test: `src/test/site-index.test.js`

**Interfaces:**

- Produces:
  - `findIndex(scripts: string[]): Map<string, string> | null`: the script text with the most `"<id 15-24 alphanumerics>":"/<path>"` pairs, as id → path; `null` when that's fewer than `MIN_INDEX_ENTRIES` (1000).
  - `idsIn(json: unknown): Set<string>`: every string `id` field (and `sys.id`) anywhere in a parsed JSON value.
  - `missingEntries(index: Map<string,string>, had: Set<string>): { id: string, path: string }[]`: index entries whose id isn't in `had`, sorted by path.
  - `rawFileFor(sitePath: string, slugFilename: (slug: string) => string): string`: the path under `raw/` a page is saved to.
  - `MIN_INDEX_ENTRIES = 1000`

- [ ] **Step 1: Write the failing tests** in `src/test/site-index.test.js`:
  - `findIndex` picks the script with the most pairs: given `[small, big]` where `small` has 2 pairs and `big` 1000+ generated pairs (`"AAAAAAAAAAAAAAA${i}":"/unit/u${i}"`), returns a Map of `big`'s size with `get("AAAAAAAAAAAAAAA0") === "/unit/u0"`.
  - `findIndex` returns `null` when the most is 999.
  - `idsIn` finds `sys.id` and nested `id`s: `idsIn({ sys: { id: "a" }, fields: { units: [{ sys: { id: "b" } }] } })` equals `new Set(["a", "b"])`.
  - `missingEntries(new Map([["x","/army/b"],["y","/unit/a"],["z","/faq"]]), new Set(["y"]))` equals `[{ id: "x", path: "/army/b" }, { id: "z", path: "/faq" }]`.
  - `rawFileFor("/army/full-tilt", s => s + ".json")` is `"army/full-tilt.json"`; `rawFileFor("/faq", ...)` is `"faq.json"`; it passes the slug through the given `slugFilename` (a long slug: the function's return is used as is).

- [ ] **Step 2: Run** `npx vitest run src/test/site-index.test.js`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement the module** with the signatures above (a global regex over each script for the pairs).

- [ ] **Step 4: Run** `npx vitest run src/test/site-index.test.js` and `npm run typecheck`. Expected: PASS, no errors.

- [ ] **Step 5: Commit** `scripts/crawl/site-index.mjs src/test/site-index.test.js`: "feat: read the rules site's own index".

### Task 2: Phase 5 in the crawl, and `--index-only`

**Files:**

- Modify: `scripts/crawl-tow-rules.mjs`

**Interfaces:**

- Consumes: Task 1's `findIndex`, `idsIn`, `missingEntries`, `rawFileFor`, `MIN_INDEX_ENTRIES`; the crawl's `getWithRetry`, `slugFilename`, `sleep`, `DELAY_MS`, `BASE_URL`, `readMeta`, `writeMeta`, `errorMessage`.
- Produces: `fetchFromIndex(rawDir: string, buildId: string): Promise<{ entries: number, fetched: string[], missing: { path: string, reason: string }[] }>`.

- [ ] **Step 1: Implement `fetchFromIndex`**: fetch the homepage, each `/_next/static/...js` it names (at `DELAY_MS`), `findIndex`; `null` → throw `Error("The site's index wasn't found in its scripts (fewer than 1000 entries): the crawl can't check for pages it missed")`. Collect `idsIn` over every `raw/**/*.json`; for each `missingEntries` item fetch `${BASE_URL}/_next/data/${buildId}${path}.json`, write to `raw/` + `rawFileFor(path, slugFilename)` unless that file exists (then report `reason: "file exists, id not in it"`), and check the fetched page's ids include the entry's (else `reason: "fetched, id not in page"`). A failed fetch: `reason` is `errorMessage(err)`. Print `Phase 5: N entries in the site's index, M missing`, each fetched and each still missing.
- [ ] **Step 2: Wire it**: `--index-only` (in `parseArgs`, documented in the header usage) runs it against `readMeta(outputDir).buildId`; a full crawl runs it after `fetchLinkedUnits`. Both write `meta.index = { entries, fetched: fetched.length, missing }` via `writeMeta` and set `process.exitCode = 1` when `missing.length`.
- [ ] **Step 3: Verify**: `npm run typecheck` and `npm run lint` clean; then `node scripts/crawl-tow-rules.mjs --index-only`. Expected: about 3,500 entries, the 24 found on 2026-12-18 fetched (or reported with reasons), `~/tow-rules/meta.json` has `index`. Run it again: 0 missing, nothing fetched.
- [ ] **Step 4: Check the rest still reads the snapshot**: `npm run compare:rules` runs; `node scripts/rules-gate/check-verbatim.mjs --snapshot ~/tow-rules --repo . --base origin/main` runs (0 passages).
- [ ] **Step 5: Commit** `scripts/crawl-tow-rules.mjs`: "feat: the crawl fetches what the site's index has and it doesn't".
