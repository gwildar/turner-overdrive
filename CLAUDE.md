# Notes for Claude

## Rules reference: check here first

A snapshot of [tow.whfb.app](https://tow.whfb.app) (the Warhammer: The Old World rules) lives outside the repo, in `~/tow-rules/`. Use it before fetching the site, and before writing or checking rules text, unit profiles, special rules, spells or items in `src/data/` or the Rules Summary in `src/phases.js`.

- `pages/{type}.md`: Markdown per section (phases, special rules, troop types and so on). Start here.
- `raw/{type}/{entry}.json`: each page's data. The text is Contentful rich text at `pageProps.entry.fields.body`. Tables are embedded entries.
- `raw/army/{slug}.json`: each army's rules, units and army list.
- `raw/unit/{slug}.json`: units the army pages only link to (mounts, some named characters).
- `comparison.md`: written by `npm run compare:rules`. It lists differences between the snapshot and the app's data.
- `meta.json`: the site's build ID and when each page was fetched.

If `~/tow-rules/` is missing or stale, `npm run crawl:rules` rebuilds it. The crawl takes about 50 minutes at 1 request per second, so ask before starting it. The snapshot is Games Workshop's content: never commit it or copy large parts of it into the repo.
