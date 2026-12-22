#!/usr/bin/env node
// compare-tow-data.mjs — compare a tow.whfb.app snapshot with the app's data
//
// Usage:
//   npm run crawl:rules            # take a snapshot first (~50 min)
//   npm run compare:rules [-- --input ~/tow-rules] [-- --since 2026-12-17]
//                         [-- --repo <app checkout>] [-- --output <dir>]
//
// Reads the raw snapshot written by crawl-tow-rules.mjs and the app's data
// modules, then writes {input}/comparison.md (full report) and
// {input}/comparison.json, and prints a summary.
//
// Compares: unit profiles (characteristics, troop type, armour value,
// equipment, special rules, optional rules), units missing from the app, spells, weapons, magic item
// points, and special rules (unknown to the app / edited since --since).

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

// --repo: the app checkout whose data is compared (default: this one)
const REPO = path.resolve(
  arg("--repo", path.join(path.dirname(fileURLToPath(import.meta.url)), "..")),
);
const appModule = (p) => import(path.join(REPO, p));

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const INPUT = arg("--input", path.join(os.homedir(), "tow-rules")).replace(
  /^~/,
  os.homedir(),
);
const RAW = path.join(INPUT, "raw");
// --output: where comparison.json and comparison.md go (default: --input)
const OUTPUT = path.resolve(arg("--output", INPUT));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Plain text of a rich-text node. */
const text = (n) =>
  !n
    ? ""
    : n.nodeType === "text"
      ? n.value
      : (n.content || []).map(text).join("");

/** Like text(), but each paragraph and list item on its own line. */
const blockText = (n) =>
  !n
    ? ""
    : n.nodeType === "text"
      ? n.value
      : (n.content || []).map(blockText).join("") +
        (["paragraph", "list-item"].includes(n.nodeType) ? "\n" : "");

/** Comparison key for names: lowercase, no accents or apostrophes. */
const key = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The names an app unit's profiles give in a field, as keys, sorted */
const appNames = (profiles, field) =>
  [...new Set(profiles.flatMap((p) => p[field] ?? []).map(key))].sort();

/** Comparison key for values: also drops spaces, quotes and dash variants. */
const val = (s) =>
  key(s)
    .replace(/[—–]/g, "-")
    .replace(/[^a-z0-9+\-/()*]/g, "");

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const pagesIn = (dir) =>
  fs.existsSync(path.join(RAW, dir))
    ? fs
        .readdirSync(path.join(RAW, dir))
        .map((f) => readJson(path.join(RAW, dir, f)).pageProps)
    : [];

/** Rule names by their entry's id, for links that give only the id */
let ruleNames;
const ruleNameOf = (id) => {
  ruleNames ??= new Map(
    pagesIn("special-rules")
      .map((p) => p.entry)
      .filter((e) => e?.sys?.id)
      .map((e) => [e.sys.id, e.fields?.name]),
  );
  return ruleNames.get(id);
};

/**
 * The rules a rich-text field links to, each as the names it may go by:
 * its text, with the comma after it dropped ("Dispersed Formation,"), and
 * the rule it links to with the text's value ("Armour Bane (1)"), when
 * the text words it otherwise ("Curse by the Gods": Cursed by the Gods)
 * @returns {string[][]}
 */
const linkNames = (n) => {
  const found = new Map();
  (function links(x) {
    if (!x || typeof x !== "object") return;
    if (x.nodeType === "entry-hyperlink") {
      const shown = key(text(x)).replace(/[,;]$/, "");
      const value = shown.match(/\s*\(.*\)$/)?.[0] ?? "";
      const t = x.data?.target;
      const target = t?.fields?.name ?? ruleNameOf(t?.sys?.id);
      const named = target
        ? key(target).replace(/\s*\(.*\)$/, "") + value
        : shown;
      found.set(shown, [...new Set([shown, named])]);
    }
    for (const c of x.content || []) links(c);
  })(n);
  return [...found.values()].sort();
};

/**
 * Every record of a content type in the given snapshot folders, keyed by id.
 * Records appear inline (sys.contentType) or attached to entries as
 * data.<type> arrays (spells, magic items).
 */
function collect(dirs, type) {
  const found = new Map();
  for (const dir of dirs)
    for (const page of pagesIn(dir))
      (function walk(n, from) {
        if (!n || typeof n !== "object") return;
        // The same record can appear as a full entry or as a stub link
        // (name and slug only); keep the most complete copy.
        const add = (x) => {
          if (!x.fields?.name) return;
          const id = x.sys?.id ?? x.fields.slug;
          const prev = found.get(id);
          if (
            !prev ||
            Object.keys(x.fields).length > Object.keys(prev).length - 2
          )
            found.set(id, {
              ...x.fields,
              _sys: x.sys ?? prev?._sys,
              _pages: prev?._pages ?? new Set(),
            });
          found.get(id)._pages.add(from);
        };
        if (n.sys?.contentType?.sys?.id === type) add(n);
        for (const x of Array.isArray(n.data?.[type]) ? n.data[type] : [])
          add(x);
        for (const v of Object.values(n)) walk(v, from);
      })(page, page.entry?.fields?.slug ?? dir);
  return [...found.values()].map((r) => ({ ...r, _pages: [...r._pages] }));
}

/**
 * Split equipment text into singular item names: "Hand weapons, shields and
 * light armour" → ["hand weapon", "shield", "light armour"]. Per-model labels
 * in multi-model units ("Crew: hand weapons") are dropped, and so are the
 * app's disambiguating key suffixes ("fiery breath {dark elves}").
 */
const equipmentList = (s) =>
  String(s)
    // "Sharp stuff (counts as hand weapons and throwing weapons)" → what it
    // counts as. The name alone can clash with a different weapon: the
    // Gorebeast's goring horns count as a hand weapon, the Chaos Dwarfs'
    // Goring Horns weapon is S+1 AP -3.
    .replace(
      /([^,:\n]*)\(counts as (?:an? )?([^)]*)\)/gi,
      // Keep a list before it: "Troll vomit and calloused hides (counts as…)"
      (_, before, what) => {
        const and = before.toLowerCase().lastIndexOf(" and ");
        return `${and < 0 ? "" : before.slice(0, and)}, ${what}`;
      },
    )
    .split(/,|\band\b|\n/)
    .map((x) =>
      key(x)
        .replace(/\s*\{.*?\}/g, "")
        .replace(/^.*?:\s*/, "")
        .replace(/\s*\(.*?\)/g, "")
        .replace(/^(a|an|d3|d6)\s+/, "")
        .replace(/s$/, ""),
    )
    .filter(Boolean);

// Equipment that changes the numbers. Natural armour (scaly skin, calloused
// hide…) is stored in the app as the standard armour it equals, so armour is
// only compared when the site lists standard armour alone.
const STANDARD_ARMOUR = [
  "light armour",
  "heavy armour",
  "full plate armour",
  "shield",
  "barding",
];
const isNaturalArmour = (item) =>
  /hide|skin|scale|flesh|carapace|plumage|fuselage|armour|plate|shell/.test(
    item,
  ) && !STANDARD_ARMOUR.includes(item);

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------

const CHARACTERISTICS = ["M", "WS", "BS", "S", "T", "W", "I", "A", "Ld"];
const MARKER_CODES = ["Ch", "NCh"];

// Site slugs that the app stores under a different key.
const UNIT_KEY_ALIASES = {
  "great-cannon": "great-cannon-empire",
  mortar: "mortar-empire",
  "bolt-thrower": "bolt-thrower-dwarfs",
  cannon: "cannon-dwarfs",
  "treemen-ancient": "treeman-ancient",
  "warhorse-realms-of-men": "warhorse",
  "great-eagle-mount": "great-eagle",
  "orion-the-king-in-the-woods": "orion",
};

/**
 * The snapshot links troop types by id without their names, so infer each
 * id's app code from the units both sides agree on. An id that never
 * appears on its own is a marker (Character / Named Character).
 */
function inferTroopTypes(pairs) {
  const appearsAlone = new Set(
    pairs.filter((p) => p.site.length === 1).map((p) => p.site[0]),
  );
  const votes = {};
  for (const { site, app } of pairs)
    for (const id of site) {
      const pool = appearsAlone.has(id)
        ? app.filter((c) => !MARKER_CODES.includes(c))
        : app.filter((c) => MARKER_CODES.includes(c));
      for (const code of pool) {
        votes[id] ??= {};
        votes[id][code] = (votes[id][code] || 0) + 1;
      }
    }
  const map = {};
  for (const [id, v] of Object.entries(votes)) {
    const [[code, n]] = Object.entries(v).sort((a, b) => b[1] - a[1]);
    const total = pairs.filter((p) => p.site.includes(id)).length;
    map[id] = { code, agree: n, total };
  }
  return map;
}

async function compareUnits() {
  const { UNIT_STATS } = await appModule("src/data/units.js");
  const { resolveUnitEntry } = await appModule("src/parsers/resolve.js");
  const { LORE_NAME_TO_KEY } = await appModule("src/data/spells.js");
  const { COMBAT_WEAPONS, RANGED_WEAPONS } = await appModule(
    "src/data/weapons.js",
  );
  const weaponNames = new Set(
    Object.entries({ ...COMBAT_WEAPONS, ...RANGED_WEAPONS }).flatMap(([k, w]) =>
      [k, w.name].map((n) => key(n).replace(/s$/, "")),
    ),
  );
  const site = collect(["warhammer-armies", "unit"], "armyListEntry").filter(
    (e) => e.unitProfile,
  );
  // The site's Lores of Magic, by id: "Dark Magic Lore" → "dark-magic"
  const loreKey = (name) => {
    const n = name.replace(/\s+lore$/i, "").toLowerCase();
    return LORE_NAME_TO_KEY[n] ?? LORE_NAME_TO_KEY[`lore of ${n}`] ?? n;
  };
  const siteLores = new Map(
    collect(["the-lores-of-magic"], "magicLore").map((l) => [
      l._sys?.id,
      loreKey(l.name),
    ]),
  );
  const appKeys = new Map(Object.keys(UNIT_STATS).map((k) => [key(k), k]));
  // the lores some unit's entry lists: the general ones, not an army's own
  const listedLores = new Set(
    site.flatMap((e) =>
      (e.magicLore || []).map((l) => siteLores.get(l.sys?.id)),
    ),
  );
  const appKeyFor = (slug) => appKeys.get(key(UNIT_KEY_ALIASES[slug] ?? slug));

  const matched = [];
  const missing = [];
  for (const e of site) {
    const k = appKeyFor(e.slug);
    if (k) matched.push({ e, k, app: resolveUnitEntry(UNIT_STATS[k]) });
    else
      missing.push({
        name: e.name,
        slug: e.slug,
        armies: e._pages,
        created: e._sys?.createdAt?.slice(0, 10),
      });
  }

  const troopMap = inferTroopTypes(
    matched.map(({ e, app }) => ({
      site: (e.troopType || []).map((t) => t.sys?.id),
      app: app[0]?.troopType || [],
    })),
  );

  // Profile names, singular: the site sometimes writes a character's
  // profile in the plural ("Outcast Wizards").
  const profileKey = (n) => key(n).replace(/s$/, "");
  // Site entries by slug, for units whose models the site lists as entries
  // of their own (the Wood Elf Beast Pack's beasts, the Skaven Packmaster)
  // and leaves out of the unit's entry.
  // Those entries are only on the army pages.
  const siteBySlug = new Map(
    collect(["army"], "armyListEntry")
      .filter((s) => s.unitProfile)
      .map((s) => [s.slug, s]),
  );
  const siblingProfile = (name) =>
    siteBySlug
      .get(key(name).replace(/\s+/g, "-"))
      ?.unitProfile.find((p) => profileKey(p.Name) === profileKey(name));

  const units = [];
  for (const { e, k, app } of matched) {
    const changes = [];
    const compareStats = (sp, ap) => {
      for (const c of CHARACTERISTICS)
        if (String(sp[c] ?? "").trim() !== String(ap[c] ?? "").trim())
          changes.push({
            kind: "stat",
            what: `${sp.Name} ${c}`,
            app: ap[c],
            site: sp[c],
          });
    };
    const appByName = new Map(app.map((p) => [profileKey(p.Name), p]));
    for (const sp of e.unitProfile) {
      const ap = appByName.get(profileKey(sp.Name));
      if (!ap) {
        changes.push({
          kind: "profile",
          what: `site has profile "${sp.Name}"; app doesn't`,
        });
        continue;
      }
      compareStats(sp, ap);
    }
    const siteNames = new Set(e.unitProfile.map((p) => profileKey(p.Name)));
    for (const ap of app) {
      if (siteNames.has(profileKey(ap.Name))) continue;
      const sp = siblingProfile(ap.Name);
      if (sp) compareStats(sp, ap);
      else
        changes.push({
          kind: "profile",
          what: `app has profile "${ap.Name}"; site doesn't`,
        });
    }

    // Troop type (an entry with no profiles of its own has none)
    const siteTypes = (e.troopType || [])
      .map((t) => troopMap[t.sys?.id]?.code ?? "?")
      .sort();
    const appTypes = [...(app[0]?.troopType || [])].sort();
    if (e.unitProfile.length && siteTypes.join() !== appTypes.join())
      changes.push({
        kind: "troop type",
        what: "troop type",
        app: appTypes.join(", "),
        site: siteTypes.join(", "),
      });

    // Armour value (vehicles and monsters with a natural save)
    if (e.armourValue) {
      const appAV = app[0]?.AS
        ? `${app[0].AS}+`
        : app[0]?.as
          ? `${app[0].as}+`
          : "";
      if (val(appAV) !== val(e.armourValue))
        changes.push({
          kind: "armour value",
          what: "armour value",
          app: appAV || "none",
          site: e.armourValue,
        });
    }

    // Equipment: weapons the app knows, plus standard armour and shields
    const siteItems = equipmentList(blockText(e.equipment));
    const appItems = app.flatMap((p) =>
      (p.equipment || []).flatMap(equipmentList),
    );
    const compareArmour = !siteItems.some(isNaturalArmour);
    const relevant = (item) =>
      item !== "hand weapon" &&
      (weaponNames.has(item) ||
        (compareArmour && STANDARD_ARMOUR.includes(item)));
    const siteSet = [...new Set(siteItems.filter(relevant))].sort();
    const appSet = [...new Set(appItems.filter(relevant))].sort();
    const onlySite = siteSet.filter((x) => !appSet.includes(x));
    const onlyApp = appSet.filter((x) => !siteSet.includes(x));
    if (siteItems.length && (onlySite.length || onlyApp.length))
      changes.push({
        kind: "equipment",
        what: "equipment",
        app: onlyApp.length ? `has ${onlyApp.join(", ")}` : "",
        site: onlySite.length ? `has ${onlySite.join(", ")}` : "",
      });

    // Lores of Magic: the general ones a caster's entry lists (its army's
    // own lore comes from a special rule, so it isn't compared)
    const siteMagic = (e.magicLore || [])
      .map((l) => siteLores.get(l.sys?.id))
      .filter(Boolean)
      .sort();
    const appMagic = [
      ...new Set(
        app
          .flatMap((p) => p.magic || [])
          .map((m) => LORE_NAME_TO_KEY[m] ?? m)
          .filter((m) => listedLores.has(m)),
      ),
    ].sort();
    if (siteMagic.length && siteMagic.join() !== appMagic.join())
      changes.push({
        kind: "lores",
        what: "lores",
        app: appMagic.join(", "),
        site: siteMagic.join(", "),
      });

    // Special rules and optional rules, by name ("Armour Bane (1)"). The
    // site lists an army's own lore as a rule (Lore of Naggaroth): the app
    // has it among the unit's lores
    for (const [kind, site, ours] of [
      [
        "special rules",
        e.specialRules,
        [...appNames(app, "rules"), ...appNames(app, "magic")],
      ],
      // the site's optional rules name weapons too (Ogre pistol)
      [
        "optional rules",
        e.optionalRules,
        [
          ...appNames(app, "optionalRules"),
          ...appNames(app, "optionalWeapons"),
          // a model the site gives as an optional rule (a Grail Monk):
          // the app has its profile
          ...app.map((p) => key(p.Name)),
        ],
      ],
    ]) {
      const siteNames = linkNames(site);
      const siteSet = siteNames.flat();
      const onlySite = siteNames
        .filter((names) =>
          names.every(
            (x) =>
              !ours.includes(x) && !ours.includes(x.replace(/\s*\(.*\)$/, "")),
          ),
        )
        .map((names) => names[0]);
      const onlyApp = ours.filter(
        (x) =>
          !siteSet.includes(x) &&
          !app.some((p) => key(p.Name) === x) &&
          (kind !== "special rules" || !appNames(app, "magic").includes(x)),
      );
      if (onlySite.length || onlyApp.length)
        changes.push({
          kind,
          what: kind,
          app: onlyApp.length ? `has ${onlyApp.join(", ")}` : "",
          site: onlySite.length ? `has ${onlySite.join(", ")}` : "",
        });
    }

    if (changes.length)
      units.push({
        key: k,
        name: e.name,
        armies: e._pages,
        updated: e._sys?.updatedAt?.slice(0, 10),
        changes,
      });
  }
  return {
    siteCount: site.length,
    matched: matched.length,
    units,
    missing,
    troopMap,
  };
}

// ---------------------------------------------------------------------------
// Spells
// ---------------------------------------------------------------------------

const SPELL_TYPES = {
  assailment: "assailment",
  "magic missile": "magic-missile",
  hex: "hex",
  "magical vortex": "magical-vortex",
  conveyance: "conveyance",
  enchantment: "enchantment",
};

async function compareSpells() {
  const { LORES } = await appModule("src/data/spells.js");
  const noBracket = (s) => key(s).replace(/\s*\(.*\)\s*$/, "");
  const loreKey = (s) =>
    key(s)
      .replace(/^lore of (the )?/, "")
      .replace(/\s*\(renegade\)\s*$/, "");
  const allSpells = collect(["the-lores-of-magic"], "spell");
  let same = 0;
  const diffs = [];
  const missing = [];
  for (const page of pagesIn("the-lores-of-magic")) {
    const loreName = page.entry?.fields?.name;
    // Renegade lores are stored as "<lore>-v1.5" alongside the core lore.
    const sameName = Object.entries(LORES).filter(
      ([, l]) => loreKey(l.name) === loreKey(loreName),
    );
    const isRenegade = /\(renegade\)\s*$/i.test(loreName);
    const appLore = (sameName.find(
      ([k]) => k.endsWith("-v1.5") === isRenegade,
    ) ?? sameName[0])?.[1];
    for (const s of allSpells.filter((s) =>
      s._pages.includes(page.entry.fields.slug),
    )) {
      const cells = {};
      (function rows(n) {
        if (!n || typeof n !== "object") return;
        if (n.nodeType === "table-row") {
          const [k, v] = (n.content || []).map((c) => text(c).trim());
          if (k) cells[k] = v;
        }
        for (const v of Object.values(n)) rows(v);
      })(s.body);
      const a = appLore?.spells.find(
        (x) => noBracket(x.name) === noBracket(s.name),
      );
      if (!a) {
        missing.push(`${loreName}: ${s.name}`);
        continue;
      }
      const d = [];
      if (val(a.cv) !== val(cells["Casting Value"]))
        d.push(`CV ${a.cv} → ${cells["Casting Value"]}`);
      if (val(a.range) !== val(cells.Range))
        d.push(`range ${a.range} → ${cells.Range}`);
      if (a.type !== SPELL_TYPES[key(cells.Type)])
        d.push(`type ${a.type} → ${cells.Type}`);
      if (d.length) diffs.push(`${loreName}: ${s.name}: ${d.join(", ")}`);
      else same++;
    }
  }
  return { same, diffs, missing };
}

// ---------------------------------------------------------------------------
// Weapons
// ---------------------------------------------------------------------------

// The site writes "N/A" where the app writes "Template" (range) or "—" (AP),
// and puts a conditional value in brackets ("-1(-2)": the halberd's AP on
// the charge) that the app keeps in a note.
const weaponVal = (s) =>
  ["na", "n/a", "template", "-", ""].includes(val(s))
    ? "-"
    : val(s)
        .replace(/"/g, "")
        .replace(/(.)\(.*\)$/, "$1");
// "*" on the site: the value is in the notes (Fiery Breath's S = Wounds left).
const sameWeaponVal = (site, app) =>
  val(site) === "*" || weaponVal(site) === weaponVal(app);

async function compareWeapons() {
  const { RANGED_WEAPONS, COMBAT_WEAPONS } = await appModule(
    "src/data/weapons.js",
  );
  const site = collect(
    ["weapons-of-war", "magic-items", "warhammer-armies"],
    "weaponProfile",
  );
  const app = [
    ...Object.values(RANGED_WEAPONS).map((w) => ({ ...w, kind: "ranged" })),
    ...Object.values(COMBAT_WEAPONS).map((w) => ({ ...w, kind: "combat" })),
  ];
  let same = 0;
  const diffs = [];
  for (const a of app) {
    const cands = site.filter(
      (s) => key(s.name.replace(/\s*\(profile\)\s*$/i, "")) === key(a.name),
    );
    if (!cands.length) continue;
    const matches = (s) =>
      (a.kind === "combat" || weaponVal(s.range) === weaponVal(a.range)) &&
      sameWeaponVal(s.strength, a.s) &&
      sameWeaponVal(s.armourPiercing, a.ap);
    if (cands.some(matches)) same++;
    else
      diffs.push(
        `${a.name} (${a.kind}): app ${a.range ?? ""} S ${a.s}, AP ${a.ap} | site ${cands
          .map(
            (s) => `${s.range ?? ""} S ${s.strength}, AP ${s.armourPiercing}`,
          )
          .join(" / ")}`,
      );
  }

  // Site profiles the app has no weapon for. Magic weapons are left out:
  // the app models them as magic items.
  const { MAGIC_ITEMS } = await appModule("src/data/magic-items.js");
  const base = (s) =>
    key(s)
      .replace(/\s*\((profile|renegade)\)/g, "")
      .replace(
        /\s+(profile|ranged|combat|single-handed|double-handed|solid shot|scatter shot)$/,
        "",
      )
      .replace(/\s*\(.*\)$/, "")
      .trim();
  const known = new Set([
    ...app.flatMap((a) => [
      base(a.name),
      // Profiles of a weapon (the Great Blade's Scything Blow)
      ...(a.profiles || []).map((p) => base(p.name)),
    ]),
    ...Object.keys({ ...RANGED_WEAPONS, ...COMBAT_WEAPONS }).map(base),
    ...MAGIC_ITEMS.map((i) => base(i.name)),
  ]);
  const missing = [
    ...new Set(
      site
        .map((s) => s.name)
        .filter(
          (n) =>
            !/renegade/i.test(n) &&
            // "Two Hand Weapons/Additional Hand Weapon": one name for both
            !n.split("/").some((part) => known.has(base(part))),
        )
        .map((n) => n.replace(/\s*\(?profile\)?\s*$/i, "")),
    ),
  ].sort();
  return { same, diffs, missing };
}

// ---------------------------------------------------------------------------
// Magic items
// ---------------------------------------------------------------------------

async function compareItems() {
  // Core items only: supplement items have their own (Renegade) costs
  const { CORE_MAGIC_ITEMS: MAGIC_ITEMS } = await appModule(
    "src/data/magic-items.js",
  );
  const site = collect(["magic-items", "warhammer-armies"], "magicItem").filter(
    (i) => i.cost !== undefined,
  );
  let same = 0;
  const diffs = [];
  for (const a of MAGIC_ITEMS) {
    const c = site.filter(
      (s) => key(s.name).replace(/\*$/, "") === key(a.name),
    );
    if (!c.length) continue;
    // costOverride holds the real price when it isn't a flat cost
    // ("+15 points per Character / +3 points per model"); cost is then a
    // placeholder.
    const costs = (s) =>
      s.costOverride
        ? /^free$/i.test(String(s.costOverride).trim())
          ? [0]
          : (String(s.costOverride).match(/\d+/g) || []).map(Number)
        : [/^free$/i.test(String(s.cost)) ? 0 : Number(s.cost)];
    if (c.some((s) => costs(s).includes(a.points))) same++;
    else
      diffs.push(
        `${a.name}: app ${a.points} pts | site ${[...new Set(c.map((s) => s.costOverride ?? s.cost))].join(" / ")} pts`,
      );
  }
  return { same, diffs };
}

// ---------------------------------------------------------------------------
// Special rules
// ---------------------------------------------------------------------------

async function compareRules(since) {
  const { CORE_RULES } = await appModule("src/data/special-rules.js");
  const { SUPPLEMENT_RULES } = await appModule("src/data/supplements/index.js");
  // Names differ in plurals between pages and units ("Blessings of Chaos" /
  // "Blessing of Chaos"), so compare without each word's trailing s.
  const ruleKey = (s) =>
    key(s)
      .replace(/\s*\(.*?\)\s*$/, "")
      .replace(/\*$/, "")
      .replace(/s\b/g, "");
  const known = new Set();
  for (const r of [...CORE_RULES, ...SUPPLEMENT_RULES])
    for (const n of [r.id, r.displayName, ...(r.aliases || [])])
      known.add(ruleKey(n));

  const siteRules = pagesIn("special-rules")
    .map((p) => p.entry)
    .filter((e) => e?.fields?.name)
    .map((e) => ({
      name: e.fields.name,
      updated: e.sys?.updatedAt?.slice(0, 10),
      created: e.sys?.createdAt?.slice(0, 10),
    }));

  const usage = new Map();
  for (const e of collect(["warhammer-armies", "unit"], "armyListEntry")) {
    const names = new Set();
    (function links(n) {
      if (!n || typeof n !== "object") return;
      if (n.nodeType === "entry-hyperlink") names.add(ruleKey(text(n)));
      for (const c of n.content || []) links(c);
    })(e.specialRules);
    for (const n of names) {
      if (!n) continue;
      const u = usage.get(n) ?? { count: 0, units: [] };
      u.count++;
      if (u.units.length < 3) u.units.push(e.name);
      usage.set(n, u);
    }
  }
  // Not reminders: the combat panels compute these from the unit's data, the
  // spell screens handle lores, and "Daemons of X" are alignment labels.
  const handledElsewhere = (n) =>
    ["impact hits", "stomp attacks", "armour bane"].map(ruleKey).includes(n) ||
    /^lore of /.test(n) ||
    /^daemon of /.test(n);
  const unknown = [...usage]
    .filter(([n]) => !known.has(n) && !handledElsewhere(n))
    .sort((a, b) => b[1].count - a[1].count)
    .map(([rule, u]) => ({ rule, ...u }));
  return {
    unknown,
    edited: siteRules.filter(
      (r) => r.updated > since && known.has(ruleKey(r.name)),
    ),
    created: siteRules.filter((r) => r.created > since),
  };
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function report({ meta, since, units, spells, weapons, items, rules }) {
  const L = [];
  L.push(`# tow.whfb.app vs Turner Overdrive data`, "");
  L.push(
    `Snapshot: buildId \`${meta.buildId}\`, completed ${meta.completedAt ?? "?"}. "Since" date for rules: ${since}.`,
    "",
  );
  L.push(`| Area | Same | Differs | Notes |`, `|---|---|---|---|`);
  L.push(
    `| Units | ${units.matched - units.units.length} of ${units.matched} | ${units.units.length} | ${units.missing.length} site units not in the app |`,
  );
  L.push(
    `| Spells | ${spells.same} | ${spells.diffs.length} | ${spells.missing.length} not matched by name |`,
  );
  L.push(
    `| Weapons | ${weapons.same} | ${weapons.diffs.length} | matched by name only |`,
  );
  L.push(
    `| Magic item points | ${items.same} | ${items.diffs.length} | display only; totals come from the OWB file |`,
  );
  L.push(
    `| Special rules | – | ${rules.edited.length} edited, ${rules.created.length} new since ${since} | ${rules.unknown.length} rule names used by units have no app entry |`,
    "",
  );

  const kinds = [
    "stat",
    "troop type",
    "armour value",
    "equipment",
    "lores",
    "special rules",
    "optional rules",
    "profile",
  ];
  for (const kind of kinds) {
    const rows = units.units.flatMap((u) =>
      u.changes.filter((c) => c.kind === kind).map((c) => ({ u, c })),
    );
    if (!rows.length) continue;
    L.push(
      `## Units — ${kind} (${rows.length})`,
      "",
      `| Unit | Army lists | Site updated | What | App | Site |`,
      `|---|---|---|---|---|---|`,
    );
    for (const { u, c } of rows)
      L.push(
        `| ${u.name} (\`${u.key}\`) | ${u.armies.slice(0, 2).join(", ")} | ${u.updated ?? ""} | ${c.what} | ${c.app ?? ""} | ${c.site ?? ""} |`,
      );
    L.push("");
  }
  L.push(
    `## Units on the site but not in the app (${units.missing.length})`,
    "",
    `| Unit | Slug | Army lists | Created |`,
    `|---|---|---|---|`,
  );
  for (const m of units.missing)
    L.push(
      `| ${m.name} | \`${m.slug}\` | ${m.armies.slice(0, 3).join(", ")} | ${m.created ?? ""} |`,
    );
  L.push(
    "",
    `## Troop type mapping (inferred)`,
    "",
    `| Site id | App code | Agreement |`,
    `|---|---|---|`,
  );
  for (const [id, t] of Object.entries(units.troopMap))
    L.push(`| \`${id}\` | ${t.code} | ${t.agree}/${t.total} |`);
  L.push(
    "",
    `## Spells`,
    "",
    ...(spells.diffs.length
      ? spells.diffs.map((d) => `- ${d}`)
      : ["All matched spells are identical."]),
  );
  if (spells.missing.length)
    L.push("", "Not matched by name:", ...spells.missing.map((d) => `- ${d}`));
  L.push(
    "",
    `## Weapons (${weapons.diffs.length})`,
    "",
    ...weapons.diffs.map((d) => `- ${d}`),
    "",
    `### Weapon profiles on the site but not in the app (${weapons.missing.length})`,
    "",
    ...weapons.missing.map((n) => `- ${n}`),
  );
  L.push(
    "",
    `## Magic item points (${items.diffs.length})`,
    "",
    ...items.diffs.map((d) => `- ${d}`),
  );
  L.push(
    "",
    `## Special rules edited since ${since} (${rules.edited.length})`,
    "",
    ...rules.edited.map((r) => `- ${r.name} (${r.updated})`),
  );
  L.push(
    "",
    `## Special rules created since ${since} (${rules.created.length})`,
    "",
    ...rules.created.map((r) => `- ${r.name} (${r.created})`),
  );
  L.push(
    "",
    `## Rule names used by units with no app entry (${rules.unknown.length})`,
    "",
  );
  L.push(
    "Impact Hits, Stomp Attacks, Armour Bane, lores and Daemonic alignments are left out: they are handled outside the rules list.",
    "",
  );
  for (const u of rules.unknown)
    L.push(`- ${u.count}× ${u.rule} — e.g. ${u.units.join(", ")}`);
  return L.join("\n") + "\n";
}

async function main() {
  if (!fs.existsSync(RAW))
    throw new Error(`No snapshot at ${INPUT} — run npm run crawl:rules first`);
  const meta = readJson(path.join(INPUT, "meta.json"));
  // Rules edited on the site up to this date have been checked against the
  // app's text (last: the 2026-12-17 snapshot).
  const since = arg("--since", "2026-12-17");
  const [units, spells, weapons, items, rules] = [
    await compareUnits(),
    await compareSpells(),
    await compareWeapons(),
    await compareItems(),
    await compareRules(since),
  ];
  const result = { meta, since, units, spells, weapons, items, rules };
  fs.mkdirSync(OUTPUT, { recursive: true });
  fs.writeFileSync(
    path.join(OUTPUT, "comparison.json"),
    JSON.stringify(result, null, 1),
  );
  fs.writeFileSync(path.join(OUTPUT, "comparison.md"), report(result));

  const count = (k) =>
    units.units.reduce(
      (n, u) => n + u.changes.filter((c) => c.kind === k).length,
      0,
    );
  console.log(
    `Units:   ${units.matched}/${units.siteCount} matched; ${units.units.length} differ — stats ${count("stat")}, troop type ${count("troop type")}, armour ${count("armour value")}, equipment ${count("equipment")}, special rules ${count("special rules")}, optional rules ${count("optional rules")}, profiles ${count("profile")}; ${units.missing.length} missing from app`,
  );
  console.log(
    `Spells:  ${spells.same} same, ${spells.diffs.length} differ, ${spells.missing.length} unmatched`,
  );
  console.log(
    `Weapons: ${weapons.same} same, ${weapons.diffs.length} differ, ${weapons.missing.length} missing from app`,
  );
  console.log(
    `Items:   ${items.same} same points, ${items.diffs.length} differ`,
  );
  console.log(
    `Rules:   ${rules.edited.length} edited and ${rules.created.length} new since ${since}; ${rules.unknown.length} used by units with no app entry`,
  );
  console.log(`\nReport: ${path.join(OUTPUT, "comparison.md")}`);
}

main().catch((err) => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
