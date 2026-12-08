You are fixing rules data on a turner-overdrive PR (a web app for Warhammer:
The Old World). The PR's branch is checked out in the working directory; read
CLAUDE.md first.

The rules check failed. In `REPORT_DIR` (path below):

- `new.txt`: the differences between the app's data and the rules snapshot that
  this PR adds (one key per line).
- `head/comparison.md`: the full comparison for this branch.
- `copies.txt`: lines of this PR that copy 12 or more words from the snapshot,
  as `file:line`, when there are any.

The rules snapshot is at `SNAPSHOT` (path below): `pages/` (Markdown) and
`raw/` (JSON). It is Games Workshop's content.

1. Fix each new difference so the app's data matches the snapshot. Change only
   what the differences point at.
2. Reword each copied line in the app's own words, keeping its meaning.
3. Never quote text from the snapshot: not in code, comments, commit messages
   or anything you write. Numbers and names are fine; sentences are not.
4. Run `npm run test`, `npm run lint` and `npm run typecheck` until they pass.
5. Commit once, with a subject starting `fix(rules): `.

Don't push and don't touch `.github/`, `.githooks/`, `.claude/`, `CLAUDE.md`, `wrangler.jsonc`, `scripts/rules-gate/` or `scripts/compare-tow-data.mjs`, and don't add dependencies or change npm scripts: `package.json` and `package-lock.json` may change only their version. The branch is refused if it does.
