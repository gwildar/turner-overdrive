# Crawl the rules site from its own index

## Why

The rules snapshot (`~/tow-rules`, written by `npm run crawl:rules`) is the
app's rules source: `compare:rules` and the CI copy check read it. The crawl
finds pages by following links from the homepage, the section pages and the
army pages. Pages nothing links to that way are never fetched, and nothing
says so. On 2026-12-18, 24 of the site's 3,503 entries were missing:

- the FAQ & errata books (Forces of Fantasy, Ravening Hordes, the Tomb
  Kings, Grand Cathay, Settra's Fury)
- Battle March, the Renegade Legacy Pack, and the scenario packs (Full Tilt,
  Seize the Tower, Upon Shrouded Shores, The Toppling of the Waystones)
- 5 Renegade units and 8 magic items (The Dolorous Blade, Sorrow's End...)

The site's menus (the table of contents and the army lists, top right) are
built from an index that ships in one of its script files: every entry's id
and page ("2h2oYjWvWw2C5qFcwt85XU": "/warhammer-armies/wood-elf-realms-army-list").

## Goal

The snapshot has every entry in the site's index, or the crawl says which
it couldn't get.

Non-goals: changing how the existing phases fetch, the snapshot's layout for
pages it already has, or what `compare:rules` compares. The official PDFs
stay a reference read by hand, not a source the crawl reads.

Anti-goal: a crawl that quietly stops finding the index (the site renames
the file or changes its shape) and reports "nothing missing".

## Approaches

1. **Crawl from the site's index** (picked). Read the index, fetch every
   entry the snapshot doesn't have, and report any it can't get. It covers
   what the menus show without depending on links.
2. Keep following links and add the army lists menu's pages. That fixes the
   book pages but not the units and items nothing links to.
3. Use the PDFs. They can't be read by a script (their terms forbid text and
   data mining), and are only ahead of the site for days after a release.

## Design

A new last phase, **Phase 5: the site's index**:

1. **Find the index.** Read the homepage's script files (`/_next/static/...js`
   in its HTML) and take the one with the most `"<entry id>":"/<path>"`
   pairs. Fewer than 1,000 pairs anywhere: the crawl fails with a message
   saying the index wasn't found, and writes nothing.
2. **What's missing.** Every entry id in the snapshot's raw JSON (`"id"`
   fields) counts as had. An index entry whose id isn't among them is
   missing.
3. **Fetch.** Each missing entry from `/_next/data/{buildId}{path}.json`, at
   the crawl's 1 request a second, saved to `raw/{first part}/{rest}.json`
   (`/army/full-tilt` → `raw/army/full-tilt.json`; `/magic-item/mansmasher`
   → `raw/magic-item/mansmasher.json`, a new folder). A one-part path goes
   to `raw/{path}.json`. An existing file is never overwritten.
4. **Report.** Print what was fetched and what still isn't there (its path
   and why), and write both to `meta.json` (`index: { entries, fetched,
missing: [{ path, reason }] }`). Entries still missing make the crawl exit non-zero (failed sub-pages only go in `meta.json`; a gap in the index is worth more noise).

`--index-only` runs just this phase against an existing snapshot, so a gap
can be filled without the 50-minute crawl.

## Consequences

- The copy check (CI) reads every raw JSON file, so it sees the new pages.
  `compare:rules` reads its own folders: the FAQ & errata and magic-item
  pages aren't compared until it's taught to (a later change, if wanted).
- After the next full crawl, `npm run upload:rules` puts the new pages in
  the bucket the CI copy check reads.

## Left to the builder

- How the index is found in a script file (a regex over the pairs is fine).
- Tests for the parts that don't need the network: finding the index in a
  script's text, working out what's missing, and the file each path saves
  to.
