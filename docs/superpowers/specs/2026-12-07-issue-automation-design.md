# Issue automation: from issue to release, with one approval

Date: 2026-12-07. Background and earlier decisions are in the design doc
"turner-overdrive: issue automation & self-hosted runner" (claude.ai).

> **Update 2026-12-08:** the home runner is retired. The `rules` check now runs on GitHub's machines and reads the snapshot from a private R2 bucket (#335). Where this document says "home runner", read that.

## Why

Handling issues by hand takes time. The goal is to have Claude take a GitHub issue
from first read to a tagged release, while gwildar stays the only gate: nothing
gets built until gwildar approves it.

## Goals

- Claude reads each new issue, works out a plan and posts it on the issue,
  with any questions it has.
- gwildar approves by adding a label. Comments that ask for changes get a
  revised plan.
- Once approved, Claude implements the plan, opens a PR, merges it when the
  checks pass, and tags a release. Approving an issue also approves its release.
- Rules data is checked against the local snapshot (`~/tow-rules/`), never the
  live site.
- Only gwildar starts a plan: by opening an issue, commenting on one, or adding
  the `plan` label (2026-12-07). Issues from other people get a comment that
  mentions @gwildar; their comments are read as context when gwildar next
  starts a plan, but never start one, so strangers can't spend tokens.

## Non-goals

- Picking up PRs from outside contributors. Those stay manual.
- Major version bumps.
- Changing workflow files. The token can't do it (it has no Workflows
  permission), so the automation can't edit itself.

## Anti-goals (a failure even if everything else works)

- Any work starting without gwildar's approval.
- Rules text from the snapshot appearing anywhere public: issues, PRs,
  commits, job logs or uploaded job files. The repo is public, and the
  snapshot is Games Workshop's content.
- Code from someone else reaching the home runner.
- Anything able to add `approved` as gwildar other than gwildar (see the token
  rule under Constraints).

## Constraints

- `main` is protected: a PR and 3 checks (`test`, `e2e`,
  `Workers Builds: turner-overdrive`), enforced for admins.
- Pushes made with the built-in `GITHUB_TOKEN` don't trigger other workflows.
  Branches, PRs, merges and tags are made with the `GH_WORKFLOW_TOKEN` secret,
  so CI runs. It's a fine-grained token for this repo only, with read and write
  access to code, issues and pull requests.
- `GH_WORKFLOW_TOKEN` is a personal token, so anything done with it shows up
  as gwildar, including adding `approved`. **Claude never holds it.** No job
  that runs Claude, or runs code Claude wrote, gets the token. That includes
  the git credentials that `actions/checkout` saves, so checkouts in those jobs
  use `persist-credentials: false`. Only `publish` jobs hold the token. They
  run fixed steps from the workflow file, which the token can't change, and
  they never add `approved`.
- Claude runs through `anthropics/claude-code-action@v1` with the
  `CLAUDE_CODE_OAUTH_TOKEN` secret.
- The home runner (`tow-runner.service`, label `tow-rules`) gives each job a fresh
  container, with the snapshot mounted read-only at `/home/runner/tow-rules`.
  When the machine is off, rules checks wait.
- The repo's Actions setting requires approval for runs from any outside
  contributor's fork PR.

## Approaches considered

|                | Where the rules are read                                                                                    | Trade-off                                                                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A (chosen)** | The code is written on GitHub's machines. A rules job on the home runner checks the PR and fixes mismatches | Keeps the job that writes code off the home machine, and only one job sees the rules. The cost is a fix loop: write without the rules, then correct |
| B              | The code is written on the home runner too                                                                  | Rules are right first time. The cost is that the job that writes code runs at home, against an earlier decision                                     |
| C              | A planning job at home passes on only what it finds, in its own words                                       | Fewer fix loops. The cost is a third job, and trusting it not to quote                                                                              |

gwildar chose A on 2026-12-07.

## Design

### Labels

| Label           | Meaning                                   | Who adds it  |
| --------------- | ----------------------------------------- | ------------ |
| `plan`          | Plan someone else's issue                 | gwildar only |
| `plan-ready`    | A plan is posted and waiting for approval | automation   |
| `approved`      | Go: implement, merge and release          | gwildar only |
| `auto`          | A PR made by the automation               | automation   |
| `needs-gwildar` | The automation stopped and needs a person | automation   |
| `working`       | Claude is planning, building or fixing    | automation   |

When a plan or build starts, the issue gets a 👀 reaction (on gwildar's
comment, when a comment started it) and the `working` label, which comes off
when the run ends however it ends. The rules check and CI fix put `working`
on an automated PR while they run. A plan or build that stops also gets
`needs-gwildar` and a comment linking the run.

### 1. Plan: `issue-plan.yml` (`ubuntu-latest`)

- **Triggers:** only gwildar: opening an issue, commenting on an open issue
  that has no `approved` label yet, or adding `plan`. Someone else opening an
  issue gets a fixed comment mentioning @gwildar, and Claude doesn't run.
  Comments from anyone else never start a run; the next run reads them.
- **What Claude does:** reads the issue and the code, then posts one plan
  comment and adds `plan-ready`. The comment says what will change, which
  files, the release type (patch or minor), and any questions. If the
  issue's author isn't gwildar, the comment also mentions @gwildar.
- **Revisions:** a later comment gets a revised plan. The plan comment is
  edited in place, so there's always one current plan.
- **Limits:** at most 5 plan runs per issue, so a chatty thread can't burn
  credits. After that, it adds `needs-gwildar` and says why.
- **Rules:** none here. If the plan touches rules data, it says that the
  rules job will check it.
- **Permissions:** read code, write issues. No token. An outside issue may try
  to steer Claude, and the worst it can do here is post a bad plan, which
  gwildar reads before approving.
- **Implementation input:** step 2 works from the approved plan comment, not
  from the issue text, so whatever an outsider wrote reaches the job that
  holds the token only through a plan gwildar has read.

### 2. Implement: `issue-implement.yml` (`ubuntu-latest`)

- **Trigger:** an issue gets the `approved` label.
- **Approval gate:** two checks, both in the workflow. Claude isn't asked to
  enforce either.
  1. The job's `if`: `github.event.sender.login == 'gwildar'`.
  2. A first step reads the issue's timeline through the API and confirms
     that the latest `labeled approved` event's actor is `gwildar`. If not,
     it removes the label and stops.
- **One at a time:** if an open PR with the `auto` label already exists, it
  comments "queued behind #N" and stops. The tag step (4) picks up queued
  issues.
- **What Claude does (job `build`, no token):** branches `auto/issue-<N>`
  from main and implements the approved plan (the current plan comment). It
  runs `npm run test`, `npm run lint` and `npm run typecheck`. It also does
  the release steps in the same PR: `npm version X.Y.Z --no-git-tag-version`
  and an update to `src/data/whats-new.js`. Then it commits. The job uploads
  the new commits as a git bundle, with the PR title and body as a file next
  to it. That's code that will be public anyway.
- **Publish (job `publish`, holds the token, never runs repo code):** a fresh
  runner downloads the bundle. It checks that the bundle holds only
  `auto/issue-<N>`, based on main, and pushes it with git hooks turned off
  (`core.hooksPath=/dev/null`). It opens the PR with the token. The PR body
  says `Closes #N`, the PR gets the `auto` label, and auto-merge is turned on
  (`gh pr merge --auto --merge`).
- **Version:** patch for fixes, minor for anything new.
- **Releases:** releasing in the implementation PR, rather than in a separate
  release PR, differs from the steps in CLAUDE.md. CLAUDE.md gets a line
  saying the automation does it this way.

### 3. Rules check: `rules-check.yml`

- **Where (2026-12-08):** the snapshot lives in a private Cloudflare R2
  bucket, `tow-rules-snapshot` (`npm run upload:rules`, under the user's own
  Wrangler login). The rules jobs run on `ubuntu-latest` and download it in
  one step, before any PR code or Claude runs, with a read-only key scoped to
  that bucket (`R2_READ_KEY_ID`/`R2_READ_SECRET`, account ID in the
  `R2_ACCOUNT_ID` variable). No PR depends on the home machine. A `scope` job
  reads the PR's file list: only PRs that touch rules data (`src/data/` except
  `whats-new.js`, `src/phases.js`) or the gate fetch the snapshot; the rest
  pass `rules` straight away. `rules` always runs, since a skipped required
  check counts as passing, and it fails if `scope` failed. Cost: within R2's
  free tier (19 MB stored, one read per rules-data PR).
- **Trigger:** `pull_request` on any PR whose branch is in this repo. Fork
  PRs skip it. A skipped job counts as passing, so making `rules` a required
  check doesn't block them; they need a manual look anyway.
- **What runs:**
  1. Check out the base commit and run `compare:rules` with a new
     `--output <dir>` option (the snapshot is read-only), saving the base
     report to a temporary folder.
  2. Check out the PR head and run it again.
  3. **Fail if the PR adds differences** that the base doesn't have.
     Differences already on main don't count.
  4. **Copy check:** fail if any line the PR adds contains a run of 12 or
     more words that also appears in the snapshot and isn't already in
     main's copy of that file. This is a new script, `scripts/check-verbatim.mjs`.
- **Fixes (`auto` PRs only):** on a failure, Claude runs in the same
  container with the snapshot and both reports. It fixes the data in the
  app's own wording and commits. The job runs the copy check again on the
  new commits, then hands them to a `publish` job, the same way as in step 2.
  That job pushes to the PR branch, which runs the checks again. Claude gets
  at most 2 attempts per PR. After that, the job adds `needs-gwildar` and
  comments with the count of differences, not their text.
- **Hardening (after review):** the copy check runs before any of the PR's
  code does, and also checks commit messages and rich text split by bold or
  italic. A fresh job on the home runner copy-checks the fix bundle again
  before `publish` pushes it. `publish` itself re-checks that nothing under
  `.github/` changes, and that fix commits carry the `fix(rules):` or
  `fix(ci):` prefix, at most 2 per branch. Claude can write only to
  `$RUNNER_TEMP/claude`, never to the runner's own files. The approval job
  passes the plan it checked to the build, and refuses if the plan changed
  after the label went on.
- **What the job may show:** the log gets pass or fail and counts only.
  Reports and Claude's working output stay as files in the container, which
  is thrown away. The only upload is the fix bundle, and only after it has
  passed the copy check. Claude's full output is turned off in the log.
- **Branch protection:** `rules` becomes a fourth required check.

### 4. Merge and tag

- Auto-merge merges the PR once all 4 required checks pass.
- `release-tag.yml` (`ubuntu-latest`) runs on a push to main. If the merge
  came from an `auto/issue-*` branch, it tags the merge commit
  `v<package.json version>` with the token and pushes the tag. It reads
  `package.json` as data and runs no repo code. Then it
  starts the oldest `approved` issue that has no PR yet (the queue in step 2).

### 5. When things fail

- **A CI check fails** (`test` or `e2e`) on an `auto` PR: Claude gets up to
  2 fix attempts on the branch, then the PR gets `needs-gwildar`. Fixes go
  through a `publish` job, as in step 2.
- **The runner is down:** the rules check waits. Nothing merges.
- **Anything unexpected:** `needs-gwildar` plus a comment. The automation
  never retries without limit.

## Left to the builder

- Prompts for each Claude step, including "never quote the snapshot".
- The exact shape of the base and head `compare:rules` diff (keyed by unit or
  rule and field).
- How the CI fix attempt is triggered (`check_suite` or `workflow_run`).
- Whether `claude.yml` (the `@claude` workflow) stays as it is. It doesn't
  conflict with this design.

## Setup outside the repo

- Create the 4 labels.
- Add `rules` to main's required checks.
- Update the claude.ai design doc's Decisions with "Rules: approach A".
