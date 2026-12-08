# Issue automation Implementation Plan

> **Update 2026-12-08:** the home runner is retired. The `rules` check now runs on GitHub's machines and reads the snapshot from a private R2 bucket (#335). Where this document says "home runner", read that.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** GitHub issues go from plan to approval (an `approved` label added by gwildar), then to a merged PR and a tagged release. Rules data is checked against `~/tow-rules` on the home runner.

**Architecture:** There are six workflows: plan, implement, rules check, CI fix, release tag, and a reusable publish workflow. Claude runs only in jobs that hold no write token. Its commits leave those jobs as a git bundle. The reusable `publish-bundle.yml` workflow is the only one that holds `GH_WORKFLOW_TOKEN`. It runs only code from main, never code from a bundle or a PR. The rules gate is two Node scripts, always run from **main's** copy and never from the PR's copy.

**Tech Stack:** GitHub Actions, `anthropics/claude-code-action@v1`, `gh`, Node 22 scripts (ESM `.mjs`), vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-issue-automation-design.md`

## Global Constraints

- `GH_WORKFLOW_TOKEN` appears only in `.github/workflows/publish-bundle.yml` and `release-tag.yml`. No job that runs Claude or repo code gets it.
- Every `actions/checkout` in a job that runs Claude or repo code sets `persist-credentials: false`.
- Every `claude-code-action` step sets `github_token: ${{ secrets.GITHUB_TOKEN }}` and `show_full_output: false`. Its job does **not** grant `id-token: write`, so the action can't mint a Claude-app token.
- Plan prompts must not tell Claude to quote the snapshot. Rules prompts say: "Never quote text from /home/runner/tow-rules. Write data in the app's own wording."
- The rules job's log shows only pass/fail, counts, and `file:line` locations. It never shows snapshot text or comparison text.
- Labels: `plan-ready`, `approved`, `auto`, `needs-gwildar`. Branches: `auto/issue-<N>`. Fix commit subjects: `fix(rules): …` and `fix(ci): …`. Each gets at most 2 per branch.
- Plan comment marker: `<!-- auto-plan runs=<n> -->` on its first line. At most 5 runs.
- The approver login is `gwildar`, written in the workflows as a literal string.
- Snapshot mount inside the runner container: `/home/runner/tow-rules`. Runner labels: `[self-hosted, tow-rules]`.
- Version bump: patch for fixes, minor for anything new, never major.
- Copy check: a run of 12 or more words, normalised. Normalised means lowercased, with every character except `[a-z0-9']` turned into a space, and split on whitespace.

## Review Focus

1. **Plan and approval race.** If gwildar adds `approved` while a plan run is still going, the implement job must use the finished plan. Both workflows share `concurrency: issue-<N>` with `cancel-in-progress: false` (Tasks 5 and 6).
2. **`approved` added by anyone but gwildar, including through `workflow_dispatch`.** The approval job checks the timeline's latest `labeled`/`approved` event actor, then removes the label and stops if it isn't gwildar. Task 6, Step 3 tests this with a dispatch on an issue that doesn't have the label.
3. **A bundle that isn't what it should be.** It might carry extra refs, or a tip that doesn't descend from main (for create) or from the current PR tip (for push). `publish-bundle.yml` must reject all three cases. Task 4 has a shell test for each.
4. **Copied text that's already on main.** A passage that's already in main's copy of the same file must not fail the copy check. Otherwise the app's existing wording blocks every PR. Task 3 has a test.
5. **The first PR, before main has the gate scripts.** `rules-check.yml` must pass with a notice when main's checkout has no `scripts/rules-gate/`. Task 7.

---

### Task 1: `compare:rules` can write elsewhere and read another checkout

**Files:**

- Modify: `scripts/compare-tow-data.mjs` (CLI section near line 25, `REPO` at line 21, `main()` around line 700)
- Create: `scripts/rules-gate/flatten.mjs`
- Test: `src/test/rules-gate.test.js`

**Interfaces:**

- Produces: CLI flags `--repo <dir>` (app checkout to read; default is the script's repo) and `--output <dir>` (where `comparison.json` and `comparison.md` go; default is `--input`).
- Produces: `flattenDifferences(result: object): string[]` in `scripts/rules-gate/flatten.mjs`.

- [ ] **Step 1: Write failing tests for `flattenDifferences`**

```js
import { flattenDifferences } from "../../scripts/rules-gate/flatten.mjs";
const result = {
  units: {
    units: [{ key: "k", changes: [{ kind: "stat", what: "M 4→5" }] }],
    missing: [{ slug: "s", name: "N" }],
    troopMap: { x: {} },
  },
  spells: { diffs: ["a"], missing: ["b"] },
  weapons: { diffs: ["c"], missing: ["d"] },
  items: { diffs: ["e"] },
  rules: {
    unknown: [{ rule: "R", count: 1, units: [] }],
    edited: [{ name: "x" }],
    created: [{ name: "y" }],
  },
};
test("flattens every app-dependent difference to a stable key", () => {
  expect(flattenDifferences(result).sort()).toEqual([
    "item:e",
    "rule-unknown:R",
    "spell-missing:b",
    "spell:a",
    "unit-missing:s",
    "unit:k:stat:M 4→5",
    "weapon-missing:d",
    "weapon:c",
  ]);
});
test("ignores rules edited/created on the site and the troop map", () => {
  expect(
    flattenDifferences(result).some((k) => k.includes("x") || k.includes("y")),
  ).toBe(false);
});
```

- [ ] **Step 2: Run it and check that it fails**

Run: `npx vitest run src/test/rules-gate.test.js`. Expected: FAIL, because the module isn't found.

- [ ] **Step 3: Implement `flattenDifferences`, `--repo` and `--output`**

`REPO` becomes `path.resolve(arg("--repo", <current default>))`. `main()` writes both files under `arg("--output", INPUT)`, creating the folder with `mkdirSync({recursive:true})`. The final `Report:` line prints that path.

- [ ] **Step 4: Run the test, then the script against the real snapshot**

Run: `npx vitest run src/test/rules-gate.test.js`. Expected: PASS.
Run: `npm run compare:rules -- --output /tmp/claude-1000/cmp && ls /tmp/claude-1000/cmp`. Expected: `comparison.json comparison.md`. Running `git status` in `~/tow-rules` isn't possible, but the mtime on `~/tow-rules/comparison.json` should be unchanged.

- [ ] **Step 5: Commit**

`git commit -m "feat(scripts): compare:rules --repo and --output; flatten differences"`

### Task 2: New-differences gate

**Files:**

- Create: `scripts/rules-gate/new-differences.mjs`
- Test: `src/test/rules-gate.test.js`

**Interfaces:**

- Consumes: `flattenDifferences` (Task 1).
- Produces: `newDifferences(base: object, head: object): string[]`, the keys in head that aren't in base. CLI: `node scripts/rules-gate/new-differences.mjs <base.json> <head.json> [--list <file>]` prints exactly `Rules: <n> new difference(s)`, writes the keys to `--list` if it's given, and exits 1 when n > 0.

- [ ] **Step 1: Write failing tests**

```js
test("only differences the head adds count", () => {
  const base = { ...result, items: { diffs: ["e"] } };
  const head = { ...result, items: { diffs: ["e", "f"] } };
  expect(newDifferences(base, head)).toEqual(["item:f"]);
});
test("fixing a difference is not a new one", () => {
  const head = { ...result, items: { diffs: [] } };
  expect(newDifferences(result, head)).toEqual([]);
});
```

- [ ] **Step 2: Run them and check that they fail.** Run `npx vitest run src/test/rules-gate.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement it.** The CLI part runs only when `import.meta.url === pathToFileURL(process.argv[1]).href`.
- [ ] **Step 4: Run the tests and check that they pass.** Then run the CLI on `/tmp/claude-1000/cmp/comparison.json` twice. Expected: `Rules: 0 new difference(s)`, exit code 0.
- [ ] **Step 5: Commit.** `feat(scripts): rules gate fails on new differences only`

### Task 3: Copy check

**Files:**

- Create: `scripts/rules-gate/check-verbatim.mjs`
- Test: `src/test/rules-gate.test.js`

**Interfaces:**

- Produces: `normalise(text: string): string[]` (words), `shingles(words: string[], n = 12): Set<string>`, `findCopies({ added: {file, line, text}[], snapshotStrings: Iterable<string>, baseText: (file) => string }): {file, line}[]`.
- Produces: a CLI, `node scripts/rules-gate/check-verbatim.mjs --snapshot <dir> --repo <head checkout> --base <sha>`. It reads the added lines from `git -C <repo> diff --unified=0 <sha>...HEAD -- . ':!package-lock.json'` and walks every string value in `<dir>/raw/**/*.json`. It prints exactly `Copy check: <n> copied passage(s)`, then one `file:line` per hit, and exits 1 when n > 0.

**Algorithm (memory-bounded):** shingle **only the added lines** into a map from shingle to `{file, line}`. Then stream the snapshot: for each JSON string value of 12 or more words, slide a 12-word window over its normalised words and look each one up in the map. A hit is dropped when the shingle also appears in `normalise(baseText(file))`. Never print shingle text.

- [ ] **Step 1: Write failing tests**

```js
const snap = [
  "Models with this special rule may reroll any failed To Hit roll when charging into combat this turn",
];
test("an added line that copies 12+ snapshot words is caught", () => {
  const added = [
    {
      file: "src/data/rules.js",
      line: 9,
      text: `text: "models with this special rule may reroll any failed to hit roll when charging",`,
    },
  ];
  expect(
    findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
  ).toEqual([{ file: "src/data/rules.js", line: 9 }]);
});
test("11 words is not a copy", () => {
  const added = [
    {
      file: "f",
      line: 1,
      text: "models with this special rule may reroll any failed to hit",
    },
  ];
  expect(
    findCopies({ added, snapshotStrings: snap, baseText: () => "" }),
  ).toEqual([]);
});
test("a passage already in main's copy of the file is not a new copy", () => {
  const line =
    "models with this special rule may reroll any failed to hit roll when charging";
  const added = [{ file: "f", line: 1, text: line }];
  expect(
    findCopies({ added, snapshotStrings: snap, baseText: () => line }),
  ).toEqual([]);
});
test("punctuation and case don't hide a copy", () => {
  expect(normalise("Models, with THIS (special) rule")).toEqual([
    "models",
    "with",
    "this",
    "special",
    "rule",
  ]);
});
```

- [ ] **Step 2: Run them and check that they fail.** Run `npx vitest run src/test/rules-gate.test.js`.
- [ ] **Step 3: Implement it.** `baseText(file)` in the CLI is `git -C <repo> show <sha>:<file>`. It returns `""` if the file is new.
- [ ] **Step 4: Run the tests, then the CLI against the real snapshot**

Run: `node scripts/rules-gate/check-verbatim.mjs --snapshot ~/tow-rules --repo . --base origin/main`. Expected: `Copy check: 0 copied passage(s)`. Record how long it takes in the commit message. It must be under 3 minutes.

- [ ] **Step 5: Commit.** `feat(scripts): copy check against the rules snapshot`

### Task 4: Reusable publish workflow

**Files:**

- Create: `.github/workflows/publish-bundle.yml`
- Test: `.github/scripts/test-publish-verify.sh` (local shell test of the verify logic)
- Create: `.github/scripts/verify-bundle.sh`. **It runs from the base ref's copy, which `publish-bundle.yml` fetches with `git show origin/main:` into a temp file. It never runs from the bundle.**

**Interfaces:**

- Produces: `workflow_call` with inputs `artifact` (string), `branch` (string, must match `^auto/issue-[0-9]+$`), `mode` (`create` | `push`), `issue` (number). Secret: `GH_WORKFLOW_TOKEN`.
- `create` pushes the branch, then runs `gh pr create --head <branch> --title <line 1 of pr.md> --body "<rest of pr.md>\n\nCloses #<issue>" --label auto`, `gh pr merge --auto --merge`, and `gh issue edit <issue> --remove-label plan-ready`.
- `push` pushes only as a fast-forward of the current remote tip.
- `verify-bundle.sh <bundle> <branch> <must-descend-from-sha>` exits 0 or 1, with a one-line reason.

- [ ] **Step 1: Write a failing shell test.** It builds temporary repos and asserts verify-bundle's exit codes in 4 cases: a good bundle (0), a bundle with 2 refs (1), a bundle whose ref name is wrong (1), and a tip that doesn't descend from the given sha (1).
- [ ] **Step 2: Run `bash .github/scripts/test-publish-verify.sh`.** Expected: FAIL, because verify-bundle.sh is missing.
- [ ] **Step 3: Implement `verify-bundle.sh` and `publish-bundle.yml`.** The job runs on `ubuntu-latest` with `permissions: {}`. It never checks out the repo: `git init`, then `git fetch <bundle> <branch>:<branch>`, and pushes with `git -c core.hooksPath=/dev/null push https://x-access-token:$TOKEN@github.com/${{ github.repository }} <branch>`. For `push`, the must-descend-from sha is `git ls-remote`'s current tip of the branch. For `create`, it's main's tip.
- [ ] **Step 4: Run the shell test (expected: PASS) and `actionlint .github/workflows/publish-bundle.yml`** (download the actionlint binary to the scratch folder; expected: no output). Also run `shellcheck .github/scripts/*.sh`.
- [ ] **Step 5: Commit.** `ci: reusable publish job, the only holder of the write token`

### Task 5: Plan workflow

**Files:**

- Create: `.github/workflows/issue-plan.yml`
- Create: `.github/prompts/plan.md`

**Interfaces:**

- Consumes: labels `plan-ready` and `needs-gwildar`, and the marker `<!-- auto-plan runs=<n> -->`.
- Produces: one plan comment per issue, starting with the marker. Task 6 reads it.

- [ ] **Step 1: Write the workflow.** It triggers on `issues: [opened]` and `issue_comment: [created]`. The job-level `if` requires: not a PR comment; no `approved` label; `comment.user.type != 'Bot'`; and the comment author is `gwildar` or the issue author (for `opened`, any author). It uses `concurrency: issue-${{ github.event.issue.number }}` and permissions `contents: read, issues: write`. Steps:
  1. Read the existing plan comment and its `runs` count. If it's 5 or more, add `needs-gwildar`, post one comment saying so, and stop.
  2. Check out with `persist-credentials: false`.
  3. Write the issue body and comments to `$RUNNER_TEMP/issue.md`.
  4. Run Claude with the prompt from `.github/prompts/plan.md` and `claude_args: --allowedTools Read,Grep,Glob,Write`. The prompt tells Claude to write the plan to `$RUNNER_TEMP/plan.md`, covering what will change, which files, patch or minor, and questions. When the author isn't gwildar, the plan starts with `@gwildar`.
  5. A fixed step creates the comment, or edits it in place, with the marker `runs=n+1` and the plan, then adds `plan-ready`.
- [ ] **Step 2: Lint.** `actionlint .github/workflows/issue-plan.yml`. Expected: no output.
- [ ] **Step 3: Commit.** `ci: plan workflow posts one living plan per issue`

### Task 6: Implement workflow

**Files:**

- Create: `.github/workflows/issue-implement.yml`
- Create: `.github/prompts/implement.md`

**Interfaces:**

- Consumes: the plan comment (Task 5) and `publish-bundle.yml` (Task 4, `mode: create`).
- Produces: `workflow_dispatch` with input `issue`, which Task 9 calls. Branch `auto/issue-<N>`.

- [ ] **Step 1: Write the workflow.** It triggers on `issues: [labeled]` (with `if: label.name == 'approved' && sender.login == 'gwildar'`) or on `workflow_dispatch`. It uses `concurrency: issue-<N>`. Jobs:
  - `approval` (`issues: write`, `pull-requests: read`). Checks that the issue is open and has `approved`. Checks that the latest `labeled` event with `label.name == 'approved'` in `gh api repos/{repo}/issues/<N>/timeline --paginate` has `actor.login == 'gwildar'`; otherwise it removes the label, comments, and fails. If an open PR has the `auto` label, it comments `Queued behind #<pr>.` and sets the output `go=false`.
  - `build` (`contents: read, issues: read`, needs approval with `go == 'true'`). Checks out main with `persist-credentials: false`, runs `npm ci`, writes the plan comment to `$RUNNER_TEMP/plan.md`, and switches to `auto/issue-<N>`. Runs Claude with `.github/prompts/implement.md` and `--allowedTools Read,Edit,Write,Glob,Grep,Bash(npm run test:*),Bash(npm run lint:*),Bash(npm run typecheck),Bash(npx prettier:*),Bash(npm version:*),Bash(git add:*),Bash(git commit:*),Bash(git status:*),Bash(git diff:*)`. The prompt covers: implement the plan; bump with `npm version <patch|minor> --no-git-tag-version`; update `WHATS_NEW` or `WHATS_NEW_FIXES` in `src/data/whats-new.js`; commit as `Claude <noreply@anthropic.com>`; write `$RUNNER_TEMP/pr.md` (title line, blank line, body). Fixed steps then check that `git rev-list main..HEAD` isn't empty, run `npm run test`, and create the bundle with `git bundle create $RUNNER_TEMP/b.bundle auto/issue-<N>`. Finally, it uploads `b.bundle` and `pr.md` as the artifact `auto-issue-<N>`.
  - `publish`: `uses: ./.github/workflows/publish-bundle.yml` with `mode: create`.
- [ ] **Step 2: Lint.** Run actionlint. Expected: no output.
- [ ] **Step 3: Commit.** `ci: implement approved issues without holding the write token`

### Task 7: Rules check workflow

**Files:**

- Create: `.github/workflows/rules-check.yml`
- Create: `.github/prompts/rules-fix.md`

**Interfaces:**

- Consumes: Tasks 1–3 scripts **from the base checkout**, and `publish-bundle.yml` with `mode: push`.
- Produces: a required check named `rules`.

- [ ] **Step 1: Write the workflow.** It triggers on `pull_request`. The job `rules` has `if: github.event.pull_request.head.repo.full_name == github.repository`, runs on `[self-hosted, tow-rules]`, and has `permissions: contents: read, pull-requests: write`. Steps:
  1. Check out the base sha into `base/` and the head into `head/` (`fetch-depth: 0`), both with `persist-credentials: false`.
  2. Set up Node 22 and run `npm ci` in both.
  3. If `base/scripts/rules-gate/` is missing, print `Rules gate not on main yet: passing.` and exit 0.
  4. Run `node base/scripts/compare-tow-data.mjs --input /home/runner/tow-rules --repo base --output $RUNNER_TEMP/base > /dev/null`, then the same for head.
  5. Run `new-differences.mjs` with `--list $RUNNER_TEMP/new.txt`, then `check-verbatim.mjs --repo head --base <base sha>`.
  6. On failure, when the branch matches `auto/issue-*` and `git log --format=%s` shows fewer than 2 `fix(rules):` commits: run Claude in `head/` with `.github/prompts/rules-fix.md` (reports in `$RUNNER_TEMP`, snapshot at `/home/runner/tow-rules`) and the same tool list as Task 6. Then re-run the copy check on the new commits. Only if it passes, bundle and upload the result and set the output `fixed=true`. The job still fails.
  7. On failure with 2 or more fix commits, add `needs-gwildar` to the PR and comment `Rules check: <n> new difference(s) after 2 fixes.`, with the count only.
- [ ] **Add the `publish` job:** `needs: rules`, `if: always() && needs.rules.outputs.fixed == 'true'`, with `mode: push`.
- [ ] **Step 2: Lint.** Run actionlint. Expected: no output.
- [ ] **Step 3: Commit.** `ci: rules check on the home runner, fixes without the write token`

### Task 8: CI fix workflow

**Files:**

- Create: `.github/workflows/ci-fix.yml`
- Create: `.github/prompts/ci-fix.md`

- [ ] **Step 1: Write the workflow.** It triggers on `workflow_run: workflows: [CI], types: [completed]`, with `if: conclusion == 'failure' && startsWith(head_branch, 'auto/issue-')`. With fewer than 2 `fix(ci):` commits on the branch, it downloads the failed jobs' logs with `gh run view <id> --log-failed > $RUNNER_TEMP/ci.log` (`actions: read`). Then it checks out the head sha with `persist-credentials: false`, runs Claude with `ci-fix.md`, and bundles and publishes with `mode: push`. With 2 or more such commits, it adds `needs-gwildar` to the PR and comments.
- [ ] **Step 2: Lint.** Run actionlint. Expected: no output.
- [ ] **Step 3: Commit.** `ci: up to two CI fixes on automated PRs`

### Task 9: Release tag and queue

**Files:**

- Create: `.github/workflows/release-tag.yml`

- [ ] **Step 1: Write the workflow.** It triggers on `push: branches: [main]`. Job 1 (`contents: read`, token `GH_WORKFLOW_TOKEN` for the tag) finds the PR with `gh api repos/{repo}/commits/<sha>/pulls`. It goes on only if the PR's head ref matches `^auto/issue-[0-9]+$`. It reads `version` from `gh api repos/{repo}/contents/package.json?ref=<sha>` (decoded with `jq`, with no checkout). If the tag `v<version>` already exists, it adds `needs-gwildar` to the issue and stops. Otherwise it creates the tag with `gh api -X POST repos/{repo}/git/refs -f ref=refs/tags/v<version> -f sha=<sha>`. Job 2 (`actions: write, issues: read`, `GITHUB_TOKEN`) picks the oldest open issue with `approved`, without `needs-gwildar`, and with no `auto/issue-<N>` branch. It runs `gh workflow run issue-implement.yml -f issue=<N>`.
- [ ] **Step 2: Lint.** Run actionlint. Expected: no output.
- [ ] **Step 3: Commit.** `ci: tag automated releases and start the next approved issue`

### Task 10: Ship it, set it up, and try it

**Files:**

- Modify: `CLAUDE.md` (Releases section). Add one line: "Automated issues (`auto/issue-N` PRs) do steps 2–3 in the implementation PR, and `release-tag.yml` tags the merge."

- [ ] **Step 1: Run the full checks locally.** `npm run test && npm run lint && npm run typecheck && npx prettier --check .`. Expected: all pass.
- [ ] **Step 2: Open the PR and merge it** once `test`, `e2e` and Workers Builds pass. `rules` will pass with the bootstrap notice.
- [ ] **Step 3: Set up the repo.** Run `gh label create` for each of the 4 labels (with colours, and descriptions from the spec's table). Add `rules` to main's required checks with `gh api -X PATCH repos/gwildar/turner-overdrive/branches/main/protection/required_status_checks -f 'contexts[]=…'`, keeping the existing 3.
- [ ] **Step 4: Approval refusal test.** Open a trial issue without `approved` and run `gh workflow run issue-implement.yml -f issue=<N>`. Expected: the `approval` job fails, and nothing is built.
- [ ] **Step 5: End-to-end trial.** gwildar opens a small real issue, for example a copy fix in `whats-new` wording. Expected, in order: a plan comment with `plan-ready`; a comment from gwildar leads to the same comment, edited, with `runs=2`; gwildar adds `approved`; an `auto/issue-N` PR with `auto` and auto-merge; the `rules` check passes on the runner; the PR merges; tag `vX.Y.Z` appears on the merge commit; the issue closes. Read each job's log and confirm that `GH_WORKFLOW_TOKEN` appears only in the publish and release-tag jobs.
- [ ] **Step 6: Update the claude.ai design doc** with what's live, and the memory file `todo-automate-issue-workflow.md`.
