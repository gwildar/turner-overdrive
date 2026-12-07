// flatten.mjs — every difference in a comparison.json (compare-tow-data.mjs)
// that depends on the app's data, as one stable string key each. Rules
// edited or created on the site, and the troop-type map, depend only on the
// snapshot, so they are left out.

/**
 * @param {any} result comparison.json, parsed
 * @returns {string[]}
 */
export function flattenDifferences(result) {
  const keys = [];
  for (const u of result.units?.units ?? [])
    for (const c of u.changes ?? [])
      keys.push(`unit:${u.key}:${c.kind}:${c.what}`);
  for (const m of result.units?.missing ?? [])
    keys.push(`unit-missing:${m.slug}`);
  for (const d of result.spells?.diffs ?? []) keys.push(`spell:${d}`);
  for (const d of result.spells?.missing ?? []) keys.push(`spell-missing:${d}`);
  for (const d of result.weapons?.diffs ?? []) keys.push(`weapon:${d}`);
  for (const d of result.weapons?.missing ?? [])
    keys.push(`weapon-missing:${d}`);
  for (const d of result.items?.diffs ?? []) keys.push(`item:${d}`);
  for (const r of result.rules?.unknown ?? [])
    keys.push(`rule-unknown:${r.rule}`);
  return keys;
}
