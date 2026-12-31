// unit-page.mjs — a unit's page (/unit/{slug}) as the snapshot keeps it
//
// It says what the army pages leave out: the unit's base size, unit size
// and special rules. Most of the page is its troop type and category, each
// with the whole text of the rules they link to, which the snapshot has in
// their own sections: those are kept as links with a name.

const LINKED = ["troopType", "unitCategory", "association"];

/**
 * An entry the page holds, as a link to it with its name
 * @param {any} entry
 */
const asLink = (entry) => ({
  sys: { type: "Link", linkType: "Entry", id: entry?.sys?.id },
  fields: { name: entry?.fields?.name, slug: entry?.fields?.slug },
});

/**
 * @param {any} json - the page's data
 * @returns {any} the same page, those entries as links
 */
export function trimUnitPage(json) {
  const { entry } = json.pageProps;
  const fields = { ...entry.fields };
  for (const key of LINKED)
    if (Array.isArray(fields[key])) fields[key] = fields[key].map(asLink);
  return { pageProps: { entry: { ...entry, fields } } };
}
