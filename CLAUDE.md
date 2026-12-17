# Notes for Claude

## Rules reference: check here first

A snapshot of [tow.whfb.app](https://tow.whfb.app) (the Warhammer: The Old World rules) lives outside the repo, in `~/tow-rules/`. Use it before fetching the site, and before writing or checking rules text, unit profiles, special rules, spells or items in `src/data/` or the Rules Summary in `src/phases.js`.

- `pages/{type}.md`: Markdown per section (phases, special rules, troop types and so on). Start here.
- `raw/{type}/{entry}.json`: each page's data. The text is Contentful rich text at `pageProps.entry.fields.body`. Tables are embedded entries.
- `raw/army/{slug}.json`: each army's rules, units and army list.
- `raw/unit/{slug}.json`: units the army pages only link to (mounts, some named characters).
- `comparison.md`: written by `npm run compare:rules`. It lists differences between the snapshot and the app's data.
- `meta.json`: the site's build ID and when each page was fetched.

If `~/tow-rules/` is missing or stale, `npm run crawl:rules` rebuilds it. The crawl takes about 50 minutes at 1 request per second, so ask before starting it. Afterwards, `npm run upload:rules` copies it to the private R2 bucket the `rules` check reads (needs `npx wrangler login`). The snapshot is Games Workshop's content: never commit it or copy large parts of it into the repo.

## Dependencies: keep them current (priority)

Keep the repo ship-shape: every dependency on its latest version. That means npm packages, GitHub Actions and Node itself. It's a priority, not a chore for later.

- Merge Dependabot's PRs as soon as their checks pass. Several at once can go in one PR, to save a rebase after each merge.
- When a major version needs code changes (a new TypeScript, eslint or Vite), make them. Don't pin the old version.
- Node is the latest LTS, set once in `.nvmrc`: the workflows and Workers Builds read it. `@types/node` follows that major.

## Releases

Release only when asked. Then:

1. Branch from main (it's protected: a PR and its 4 checks, test, e2e, rules (checks rules-data PRs against the snapshot) and Workers Builds, are required).
2. `npm version X.Y.Z --no-git-tag-version`.
3. Update `src/data/whats-new.js` (`WHATS_NEW`, `WHATS_NEW_FIXES`) for what's changed since the last release, then `npm run changelog`: it adds the release's section to `CHANGELOG.md` from what `whats-new.js` gained since the last tag.
4. Open a PR, and merge it once the checks pass.
5. `release-tag.yml` tags the merge `vX.Y.Z` when it changes `package.json`'s version, from any branch, and `release.yml` then publishes a GitHub Release with the version's `CHANGELOG.md` section as its notes. Every release is tagged: check that the tag and the Release appeared (`gh release list`). If one didn't, tag the merge by hand (`git tag -a vX.Y.Z -m vX.Y.Z <merge sha> && git push origin vX.Y.Z`: the local git config refuses a tag without a message).

Automated issues (`auto/issue-N` PRs) do steps 2–3 in the implementation PR, `npm run changelog` included. The PR doesn't merge itself: it links the branch's Workers preview, gwildar tests it and merges, and `release-tag.yml` tags the merge. See `docs/superpowers/specs/2026-12-07-issue-automation-design.md`.
