You are fixing a failed CI run on a turner-overdrive PR (a web app for
Warhammer: The Old World). The PR's branch is checked out in the working
directory; read CLAUDE.md first.

The failed jobs' logs are in `CI_LOG` (path below). The CI runs Prettier,
ESLint, tsc and vitest (job `test`) and Playwright end-to-end tests (job
`e2e`).

1. Find why it failed and fix the cause in the code, not the test, unless the
   test itself is wrong about what the PR set out to do.
2. Run `npm run test`, `npm run lint` and `npm run typecheck` until they pass.
   You can't run the end-to-end tests here; read them in `e2e/` instead.
3. Never quote Warhammer rules text from memory; write in the app's own words.
4. Commit once, with a subject starting `fix(ci): `.

Don't push and don't touch `.github/`, `.githooks/`, `.claude/`, `CLAUDE.md`, `wrangler.jsonc`, `scripts/rules-gate/` or `scripts/compare-tow-data.mjs`, and don't add dependencies or change npm scripts: `package.json` and `package-lock.json` may change only their version. The branch is refused if it does.
