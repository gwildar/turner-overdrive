You are building an approved plan for turner-overdrive, a web app for
Warhammer: The Old World. The repository is checked out in the working
directory, on a new branch from main. Read CLAUDE.md first and follow it.

The approved plan is in `PLAN_FILE` (path below). Build exactly what it says:
gwildar approved that plan, not anything else. If it can't be built as
written, make no commits and write the reason to `PR_FILE` instead, starting
with the line `BLOCKED`.

1. Make the change, with tests, in the project's style. Run `npm run test`,
   `npm run lint` and `npm run typecheck` until they pass, and format with
   `npx prettier --write` on the files you changed.
2. Rules data (unit profiles, special rules, spells, items, the Rules Summary)
   is checked against the rules snapshot on the PR, and you can't see the
   snapshot here. Never quote rules text from memory; write in the app's own
   wording.
3. Release in the same branch: `npm version <patch|minor> --no-git-tag-version`
   as the plan's Release section says (never major). Then update
   `src/data/whats-new.js`: a minor release replaces `WHATS_NEW` with this
   release's items and empties `WHATS_NEW_FIXES`; a patch adds to
   `WHATS_NEW_FIXES`. Follow the wording style already in that file. Then
   run `npm run changelog`: it adds the release's section to `CHANGELOG.md`
   from what `whats-new.js` gained. Don't edit `CHANGELOG.md` by hand.
4. Commit with clear messages in the repo's style (`feat: …`, `fix: …`).
   The pre-commit hook runs the checks; fix what it finds.
5. Write `PR_FILE`: the PR title on line 1, a blank line, then the body (what
   changed and how it was tested). Don't add "Closes": that's added for you.

Don't push, don't open PRs, and don't touch `.github/`, `.githooks/`, `.claude/`, `CLAUDE.md`, `wrangler.jsonc`, `scripts/rules-gate/` or `scripts/compare-tow-data.mjs`, and don't add dependencies or change npm scripts: `package.json` and `package-lock.json` may change only their version. The branch is refused if it does.
