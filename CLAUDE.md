# Notes for Claude

## Rules reference: check here first

A snapshot of [tow.whfb.app](https://tow.whfb.app) (the Warhammer: The Old World rules) lives outside the repo, in `~/tow-rules/`. Use it before fetching the site, and before writing or checking rules text, unit profiles, special rules, spells or items in `src/data/` or the Rules Summary in `src/phases.js`.

- `pages/{type}.md`: Markdown per section (phases, special rules, troop types and so on). Start here.
- `raw/{type}/{entry}.json`: each page's data. The text is Contentful rich text at `pageProps.entry.fields.body`. Tables are embedded entries.
- `raw/army/{slug}.json`: each army's rules, units and army list.
- `raw/unit/{slug}.json`: units the army pages only link to (mounts, some named characters).
- `comparison.md`: written by `npm run compare:rules`. It lists differences between the snapshot and the app's data.
- `missing-text.md`: written by `npm run compare:text`. It lists the magic items and special rules whose official text has a number, a limit or a lasting change that the app's lacks: leads to check by eye, not proof.
- `meta.json`: the site's build ID and when each page was fetched.

If `~/tow-rules/` is missing or stale, `npm run crawl:rules` rebuilds it. The crawl takes about 50 minutes at 1 request per second, so ask before starting it. Afterwards, `npm run upload:rules` copies it to the private R2 bucket the `rules` check reads (needs `npx wrangler login`). The snapshot is Games Workshop's content: never commit it or copy large parts of it into the repo.

## Rules versions: kept apart

An army is played under one of these rules versions. Each has its own source and its own data:

| Version              | Source                                      | Data                                                                  |
| -------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| Legacy (the default) | [tow.whfb.app](https://tow.whfb.app)        | `src/data/units/`, `src/data/special-rules/` and the other core files |
| Renegade v1.5        | the Renegade Legacy Pack PDF (Square Based) | `src/data/supplements/rlp-v1.5.js`                                    |
| Renegade drafts      | Google Docs, one for each army              | `src/data/supplements/<army>-renegade.js`                             |
| Renegade finals      | Google Docs, one for each army              | `src/data/supplements/<army>-final.js`                                |

- **Layers:** a final holds only what it changes from its draft and falls back to it, a draft falls back to v1.5, and v1.5 falls back to legacy. A final sits beside its draft in the picker: Old World Builder still makes lists for the drafts, Battle Builder for the finals. `SUPPLEMENT_VERSIONS` in `src/data/supplements/index.js` lists the versions each Renegade composition offers. The player chooses one in Settings, and `getRuleset(composition, version)` in `src/parsers/resolve.js` builds the data for it. A legacy army always gets the legacy data alone.
- **Keep them apart:** a rule, unit or item that differs between versions goes in that version's file, never in the legacy data. A Renegade unit has its own entry (`war-hydra-renegade`), and a Renegade rule its own id where its name is a legacy rule's.
- **Sources of truth:**
  - The `~/tow-rules/` snapshot covers legacy only. Its army pages don't give every unit's special rules: a unit's page does (`https://tow.whfb.app/_next/data/{buildId}/unit/{slug}.json`, with `buildId` from `meta.json`).
  - The Renegade drafts are Google Docs: read them with the Google Docs connector (`read_doc`, with the document id from the link). The [index of all drafts](https://docs.google.com/document/d/16kAE-p_CWbsH0XatDPuRao6TngSw-KSweUnJa81kOXE/edit) links each army's latest draft:
    - [Dark Elves](https://docs.google.com/document/d/1DxVMfxgaDnemxkmqxatHZwGNv0i1rRoekbsmVKgmRmA/edit) v1.5.2.2, and the [final](https://docs.google.com/document/d/1bBIh_5iF_xPgQOMYukj0gz_Q5OaLf7I5NpWYoYnoQtQ/edit) v1.5.3.2.1
    - [Skaven](https://docs.google.com/document/d/1QAt19do6rdvZgE8E6wLxUBkxfLBwdWYncAiof01vFHQ/edit) v1.5.2.2
    - [Ogre Kingdoms](https://docs.google.com/document/d/1MaoPo4ytwOQLUdWPopfVpfBt7_qC_UZD6EX7xO6Ysag/edit) v1.5.2.2, and the [final](https://docs.google.com/document/d/1VgWX6gYlYBYgSPPPWsuJrGVhPPCT2FqZ7_JO_UxYsjs/edit) v1.5.3.2.1
    - [Chaos Dwarfs](https://docs.google.com/document/d/1ffg5nPSrhOhMSmX2vTs6_WXOCEwmxA5Hjwy8MdPFXS0/edit) v1.5.2.2
    - [Daemons of Chaos](https://docs.google.com/document/d/1PqK0inmbov-jpfeOoUq563v1IjsVNRShfnH_WM9mpYk/edit) (hotfix)
    - [Lizardmen](https://docs.google.com/document/d/10JbMnZzdadz5bT8WrTIcFzWilhbRWy-chHc6XLf9w4o/edit) v1.5.2.2
    - [Vampire Counts](https://docs.google.com/document/d/19fZUYGvDSKilKPnZhLpd6ZZ8PYJWqfaapEFgs1oNeEs/edit) v1.5.3.1

    Check the index for newer drafts: when one appears, the app's version for that army (`SUPPLEMENT_VERSIONS`) needs updating too. As with the snapshot, never copy a draft's text into the repo: paraphrase it.

  - Renegade v1.5 is [the Renegade Legacy Pack v1.5 PDF](https://downloads.squarebased.com/renegade-packs/the-renegade-legacy-pack-v1.5.pdf), the canonical source for that version. Keep a copy at `~/tow-rules/renegade/the-renegade-legacy-pack-v1.5.pdf`, outside the repo; if it's missing, download it (the network must allow `downloads.squarebased.com`) or ask the user to upload it. Its text doesn't extract (the fonts scramble it): read its pages as images (`Read` with `pages`). Each army has a Renegade Army List page and Renegade Rules Changes pages, which list what v1.5 adds, deletes or changes in that army's legacy list: anything not listed is as in the legacy rules.
  - As with the snapshot, never commit the PDF or copy its text into the repo.
- **The army builders mark a list's version:**
  - Battle Builder: the force template (`tow/dark-elves/de-renegade`, `…/doc-renegade-v1`) and its version.
  - Old World Builder: `armyComposition` (`de-renegade`) and `army` (`dark-elves-renegade_2`).
- **Checking data against lists:** load each list in the version it was built for. A Renegade list loaded as legacy or v1.5 makes the draft's rules look missing.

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
