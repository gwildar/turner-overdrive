// site-index.mjs — the rules site's own index of its entries, and the
// pages a snapshot lacks from it
//
// tow.whfb.app builds its menus (the table of contents, the army lists)
// and the links in its rules text from a map of every entry's id to its
// page, shipped in one of its scripts: "2h2oYjWvWw2C5qFcwt85XU":
// "/warhammer-armies/wood-elf-realms-army-list". The crawl reads it to
// fetch the pages nothing links to.

/** Fewer pairs than this in every script: the index wasn't found */
export const MIN_INDEX_ENTRIES = 1000;

const PAIR = /"([A-Za-z0-9]{15,24})":"(\/[a-z0-9][a-z0-9/-]*)"/g;

/**
 * The site's index: the script with the most id → page pairs
 * @param {string[]} scripts - the text of the site's scripts
 * @returns {Map<string, string> | null} id → page path, or null when no
 *   script has MIN_INDEX_ENTRIES
 */
export function findIndex(scripts) {
  /** @type {Map<string, string> | null} */
  let best = null;
  for (const text of scripts) {
    const pairs = new Map([...text.matchAll(PAIR)].map((m) => [m[1], m[2]]));
    if (!best || pairs.size > best.size) best = pairs;
  }
  return best && best.size >= MIN_INDEX_ENTRIES ? best : null;
}

/**
 * Every entry in a page's data (its own, and those of the entries it holds:
 * an army page's units): an object whose sys is an Entry. Not one it only
 * links to ({ sys: { type: "Link", linkType: "Entry", id } }), whose page
 * the snapshot may not have
 * @param {unknown} json
 * @returns {Set<string>}
 */
export function idsIn(json) {
  /** @type {Set<string>} */
  const ids = new Set();
  (function walk(/** @type {unknown} */ n) {
    if (!n || typeof n !== "object") return;
    const sys = /** @type {{ sys?: { type?: unknown, id?: unknown } }} */ (n)
      .sys;
    if (sys?.type === "Entry" && typeof sys.id === "string") ids.add(sys.id);
    for (const v of Object.values(n)) walk(v);
  })(json);
  return ids;
}

/**
 * The index's entries a snapshot hasn't, by page path
 * @param {Map<string, string>} index - id → page path
 * @param {Set<string>} had - the snapshot's entry ids
 * @returns {{ id: string, path: string }[]}
 */
export function missingEntries(index, had) {
  return [...index]
    .filter(([id]) => !had.has(id))
    .map(([id, path]) => ({ id, path }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Where under raw/ a page is saved: a section's entry in its folder
 * ("/army/full-tilt" → "army/full-tilt.json"), a page of its own beside
 * them ("/faq" → "faq.json")
 * @param {string} sitePath
 * @param {(slug: string) => string} slugFilename - the crawl's file name
 *   for a slug
 */
export function rawFileFor(sitePath, slugFilename) {
  const [section, ...rest] = sitePath.replace(/^\//, "").split("/");
  return rest.length
    ? `${section}/${slugFilename(rest.join("/"))}`
    : `${section}.json`;
}

/**
 * Whether the index has more than a tenth fewer entries than last time:
 * part of it may have moved to a script the homepage doesn't name, so what
 * it says is missing can't be trusted
 * @param {number} size - its entries now
 * @param {number | undefined} previous - last time's (meta.json)
 */
export const indexShrank = (size, previous) =>
  previous !== undefined && size < previous * 0.9;
