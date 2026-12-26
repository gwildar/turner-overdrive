/**
 * The army list: every unit's profile, kit, magic items and special rules
 * on one screen, for an opponent's question in any phase. Opened from the
 * game header (like the blast template); reference only, no game state.
 * Rules and items are chips that open the same sheet as everywhere else.
 */
import { loadStoredArmy } from "../army.js";
import { plainChip } from "../core/rules/step-chips.js";
import { renderChip, escapeAttr } from "../widgets/chip.js";
import { LORES } from "../data/spells.js";
import { getWeapon } from "../data/weapons.js";
import { weaponTables } from "../data/version-weapons.js";
import { ARMOUR } from "../data/equipment.js";
import { displayUnitName } from "../utils/unit-name.js";
import { roleTags } from "../utils/roles.js";
import { applyApMod } from "../parsers/weapons.js";
import { withoutArmyTag, withoutBrackets } from "../utils/kit.js";
import { mainProfile } from "../utils/unit-profile.js";
import { ruleLabel } from "../utils/rules.js";

/** The list's sections, in army-list order */
const SECTIONS = [
  ["characters", "Characters"],
  ["lords", "Lords"],
  ["heroes", "Heroes"],
  ["core", "Core"],
  ["special", "Special"],
  ["rare", "Rare"],
  ["mercenaries", "Mercenaries"],
  ["allies", "Allies"],
];

const STATS = ["M", "WS", "BS", "S", "T", "W", "I", "A", "Ld"];

/** @type {HTMLElement | null} */
let opener = null;
/** @type {((e: KeyboardEvent) => void) | null} */
let onKey = null;

/**
 * A rule or item as a chip that opens it; plain text if the app has no
 * text for it
 * @param {string} name
 * @param {import("../types").Unit} unit
 * @param {string} [owner] - its name, as the sheet gives it
 */
const chipOrText = (name, unit, owner = unit.name) => {
  const chip = plainChip(name, { owner, version: unit.rulesVersion });
  return chip
    ? renderChip({ ...chip, name })
    : `<span class="text-[11px] text-wh-muted">${name}</span>`;
};

/**
 * A mount's profile line, from its data: T and W as the bonus it gives its
 * rider ("(+1)") unless it has its own (a ridden monster)
 * @param {import("../types").Mount} m
 */
function mountLine(m) {
  /**
   * @param {number | string | null | undefined} own
   * @param {number | string | null | undefined} plus
   */
  const bonus = (own, plus) => (own ? `${own}` : plus ? `(+${plus})` : "-");
  return {
    Name: m.name,
    M: `${m.m ?? "-"}`,
    WS: `${m.ws ?? "-"}`,
    BS: "-",
    S: `${m.s ?? "-"}`,
    T: bonus(m.t, m.tBonus),
    W: bonus(m.w, m.wBonus),
    I: `${m.i ?? "-"}`,
    A: `${m.a ?? "-"}`,
    Ld: "-",
  };
}

/**
 * A unit's profile lines: its own, its mount's (unless a line already
 * names it), its detachments'
 * @param {import("../types").Unit} u
 */
function profileLines(u) {
  const lines = [...(u.stats ?? [])];
  const mount = u.mount;
  if (mount && !lines.some((l) => l.Name === mount.name))
    lines.push(mountLine(mount));
  for (const d of u.detachments ?? []) lines.push(...(d.stats ?? []));
  return lines;
}

/** @param {any[]} lines */
function profileTable(lines) {
  if (lines.length === 0) return "";
  return `<div class="overflow-x-auto mt-1.5">
    <table class="text-xs font-mono border-collapse">
      <thead><tr class="text-wh-muted">
        <th class="text-left font-normal pr-3 py-0.5">Model</th>
        ${STATS.map((s) => `<th class="font-normal px-1.5 py-0.5">${s}</th>`).join("")}
      </tr></thead>
      <tbody>${lines
        .map(
          (l) => `<tr class="border-t border-wh-border/60">
          <td class="text-left font-sans text-wh-text pr-3 py-0.5 whitespace-nowrap">${l.Name ?? ""}</td>
          ${STATS.map((s) => `<td class="text-center text-wh-text px-1.5 py-0.5">${l[s] ?? "-"}</td>`).join("")}
        </tr>`,
        )
        .join("")}</tbody>
    </table>
  </div>`;
}

/**
 * The ranged weapon a kit entry is, if any: it has a weapon line of its own
 * @param {string} e
 * @param {import("../types").Unit} u - whose kit
 */
const rangedWeaponOf = (e, u) =>
  getWeapon(
    weaponTables(u.rulesVersion).ranged,
    withoutArmyTag(e).toLowerCase(),
  ) ?? null;

/**
 * The longest key of a table a kit entry names ("great weapon" over
 * "weapon"), or undefined
 * @param {Record<string, unknown>} table
 * @param {string} entry
 */
function keyIn(table, entry) {
  const lower = withoutArmyTag(entry).toLowerCase();
  return Object.keys(table)
    .filter((k) => lower.includes(k))
    .sort((a, b) => b.length - a.length)[0];
}

/** @param {string} r - a rule, ending in a full stop */
const sentence = (r) => (/[.!?]$/.test(r) ? r : `${r}.`);

/**
 * A combat weapon's sheet: its Strength, AP and rules, a line per profile
 * (a weapon with two)
 * @param {{ name: string, s: string, ap?: string, rules?: string[], notes?: string[] }[]} profiles
 */
const weaponText = (profiles) =>
  profiles
    .map(
      (w) =>
        `${profiles.length > 1 ? `<b>${w.name}:</b> ` : ""}${[`Strength ${w.s}, AP ${w.ap || "—"}.`, ...(w.rules ?? []).map(sentence), ...(w.notes ?? [])].join(" ")}`,
    )
    .join("<br>");

/**
 * A kit entry's chip: a combat weapon (the unit's own profile of it, as
 * this army has it), or armour, a shield or barding; null for the rest
 * @param {string} entry - as listed ("lances")
 * @param {import("../types").Unit} u
 * @returns {import("../widgets/types").Chip | null}
 */
function kitChip(entry, u) {
  const chip = (/** @type {string} */ id, /** @type {string} */ text) => ({
    key: `equipment:${id}`,
    name: entry,
    kind: /** @type {const} */ ("equipment"),
    text,
    table: null,
    units: [u.name],
    inline: false,
  });
  const { combat } = weaponTables(u.rulesVersion);
  const weaponKey = keyIn(combat, entry);
  if (weaponKey) {
    const base = combat[weaponKey];
    const own = (u.weapons ?? [])
      .filter((w) => w.name === base.name || w.choiceOf === base.name)
      .map((w) => ({ ...w, ap: applyApMod(w.ap, u.meleeApMod ?? 0) }));
    return chip(
      base.name,
      weaponText(own.length ? own : (base.profiles ?? [base])),
    );
  }
  const armourKey = keyIn(ARMOUR, entry);
  return armourKey
    ? chip(ARMOUR[armourKey].name, ARMOUR[armourKey].text)
    : null;
}

/**
 * Its mounts, each with its own kit: the mount the list chose ("Black
 * Dragon: Wicked claws, Serrated maw, Full plate armour"), and a later
 * profile with kit of its own (a Shugengan's Great Spirit Longma's Crown
 * of horns). Not a ranged weapon: it has its own line
 * @param {import("../types").Unit} u
 * @returns {string[]}
 */
function mountsOf(u) {
  const bare = (/** @type {string} */ e) =>
    withoutBrackets(withoutArmyTag(e)).toLowerCase().replace(/s$/, "");
  const shooting = new Set((u.shootingWeapons ?? []).map((w) => bare(w.name)));
  /**
   * @param {string} name
   * @param {string[]} kit
   */
  const withKit = (name, kit) => {
    const own = kit.filter(
      (e) => !rangedWeaponOf(bare(e), u) && !shooting.has(bare(e)),
    );
    const pieces = own.map((e) => e.charAt(0).toUpperCase() + e.slice(1));
    return pieces.length ? `${name}: ${pieces.join(", ")}` : name;
  };
  const [first, ...others] = u.stats ?? [];
  const sameKit = (/** @type {string[] | undefined} */ kit) =>
    (kit ?? []).join("|") === (first?.equipment ?? []).join("|");
  return [
    ...(u.mount ? [withKit(u.mount.name, u.mount.weapons ?? [])] : []),
    ...others
      .filter((p) => p.Name !== u.mount?.name && !sameKit(p.equipment))
      .flatMap((p) => {
        const named = withKit(p.Name, p.equipment ?? []);
        return named === p.Name ? [] : [named];
      }),
  ];
}

/**
 * Its kit as listed (weapons and armour as chips; mount and command as
 * text), then its magic items as chips. A weapon with a line of its own
 * (a Bombard's bombard) is left to that line; each piece once.
 * @param {import("../types").Unit} u
 */
function kitLine(u) {
  const owner = u.name;
  const seen = new Set();
  const kit = [];
  const shooting = new Set(
    (u.shootingWeapons ?? []).map((w) => w.name.toLowerCase()),
  );
  for (const e of u.kit ?? mainProfile(u)?.equipment ?? []) {
    // a crew's weapon too ("Harpoon launcher (Ogre Crew)")
    const bare = withoutBrackets(withoutArmyTag(e));
    if (rangedWeaponOf(bare, u) || shooting.has(bare.toLowerCase())) continue;
    const entry = withoutArmyTag(e);
    const chip = kitChip(entry, u);
    const id = chip?.key ?? entry.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    kit.push(
      chip
        ? renderChip(chip, { inLine: true })
        : `<span class="text-xs text-wh-muted">${entry}</span>`,
    );
  }
  const extras = [
    ...mountsOf(u),
    ...(u.hasChampion ? ["Champion"] : []),
    ...(u.hasStandard ? ["Standard bearer"] : []),
    ...(u.hasMusician ? ["Musician"] : []),
    ...(u.isCaster && u.wizardLevel
      ? [
          `Level ${u.wizardLevel} Wizard${u.activeLore && LORES[u.activeLore] ? ` · ${LORES[u.activeLore].name}` : ""}`,
        ]
      : []),
  ].map((t) => `<span class="text-xs text-wh-muted">${t}</span>`);
  const items = (u.magicItems ?? []).map((i) => chipOrText(i.name, u, owner));
  const line = [...kit, ...extras];
  return `${line.length ? `<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-1" data-kit>${line.join("")}</div>` : ""}
    ${items.length ? `<div class="flex flex-wrap gap-x-3 gap-y-1 mt-1">${items.join("")}</div>` : ""}`;
}

/**
 * Its shooting weapons, each then its other profiles (a Cannon's
 * Grapeshot), and its mount's breath; each once
 * @param {import("../types").Unit} u
 * @returns {import("../data/types").RangedWeapon[]}
 */
const shootingWeaponsOf = (u) => {
  const { ranged } = weaponTables(u.rulesVersion);
  const breath = u.mount?.breath
    ? (getWeapon(ranged, u.mount.breath.toLowerCase()) ?? [])
    : [];
  const all = [breath, ...(u.shootingWeapons ?? [])]
    .flat()
    .flatMap((w) => [
      w,
      ...(w.altProfiles ?? []).flatMap((k) => getWeapon(ranged, k) ?? []),
    ]);
  return all.filter((w, i) => all.findIndex((o) => o.name === w.name) === i);
};

/**
 * Each shooting weapon it has: range, S and AP, then its rules as chips
 * and its notes
 * @param {import("../types").Unit} u
 */
function weaponLines(u) {
  return shootingWeaponsOf(u)
    .map((w) => {
      const rules = (w.rules ?? []).map((r) => chipOrText(r, u));
      const notes = w.notes ?? [];
      return `<div class="mt-1.5" data-weapon-line>
      <div class="text-xs text-wh-text">${w.name} <span class="font-mono text-wh-muted">${w.range ?? "-"} · S ${w.s ?? "-"} · AP ${w.ap ?? "-"}</span></div>
      ${rules.length ? `<div class="flex flex-wrap gap-x-3 gap-y-1 mt-0.5">${rules.join("")}</div>` : ""}
      ${notes.length ? `<p class="text-xs text-wh-muted mt-0.5">${notes.join(" · ")}</p>` : ""}
    </div>`;
    })
    .join("");
}

/** @param {import("../types").Unit} u */
function unitCard(u) {
  const name = u.customName ? u.name : displayUnitName(u.name, u.strength ?? 1);
  // each once (lists sometimes name a rule twice)
  const rules = [...new Set((u.specialRules ?? []).map(ruleLabel))].map(
    (name) => chipOrText(name, u),
  );
  // the mount's own rules, as its profile gives them
  const mountRules = [...new Set(u.mount?.rules ?? [])].map((name) =>
    chipOrText(name, u),
  );
  return `
    <article class="rounded-lg bg-wh-card p-3" data-army-list-unit="${escapeAttr(name.toLowerCase())}">
      <div class="flex justify-between items-baseline gap-2">
        <h3 class="text-sm font-semibold text-wh-text">${name}${(u.strength ?? 1) > 1 ? ` <span class="font-normal text-wh-muted">x${u.strength}</span>` : ""}${roleTags(u)}</h3>
        <span class="shrink-0 font-mono text-[11px] text-wh-muted">${u.points} pts</span>
      </div>
      ${kitLine(u)}
      ${weaponLines(u)}
      ${rules.length ? `<div class="flex flex-wrap gap-x-3 gap-y-1 mt-1.5"><span class="text-[11px] text-wh-accent-dim">${u.mount ? `${name} rules` : "Special rules"}</span>${rules.join("")}</div>` : ""}
      ${mountRules.length ? `<div class="flex flex-wrap gap-x-3 gap-y-1 mt-1.5" data-mount-rules><span class="text-[11px] text-wh-accent-dim">${u.mount?.name} rules</span>${mountRules.join("")}</div>` : ""}
      ${profileTable(profileLines(u))}
    </article>`;
}

/** @param {import("../types").Army} army */
function sheetHtml(army) {
  const sections = SECTIONS.map(([key, title]) => {
    const units = army.units.filter((u) => u.category === key);
    if (units.length === 0) return "";
    const points = units.reduce((sum, u) => sum + (u.points ?? 0), 0);
    return `
      <section class="space-y-2" data-army-list-section>
        <h3 class="text-xs uppercase tracking-wide text-wh-accent-dim">${title} <span class="font-mono normal-case">[${points} pts]</span></h3>
        ${units.map(unitCard).join("")}
      </section>`;
  }).join("");
  return `
    <div data-close class="absolute inset-0 bg-black/60"></div>
    <div class="relative w-full max-w-2xl h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-wh-border bg-wh-surface shadow-2xl">
      <div class="p-4 pb-2 border-b border-wh-border">
        <div class="flex items-center justify-between gap-2">
          <h2 id="army-list-title" class="text-lg font-bold text-wh-text">${army.name} <span class="font-mono text-sm font-normal text-wh-muted">[${army.points} pts]</span></h2>
          <button id="army-list-close" type="button" class="rounded-lg px-2 py-1 text-wh-muted hover:text-wh-text" aria-label="Close">&#10005;</button>
        </div>
        <label class="sr-only" for="army-list-search">Find a unit</label>
        <input id="army-list-search" type="search" placeholder="Find a unit…" autocomplete="off"
          class="mt-2 w-full rounded-lg border border-wh-border bg-wh-card px-3 py-1.5 text-sm text-wh-text placeholder:text-wh-muted" />
      </div>
      <div class="overflow-y-auto p-4 space-y-4">${sections}</div>
    </div>`;
}

/**
 * Open the army list.
 * @param {{ opener?: HTMLElement | null }} [opts]
 */
export function openArmyList({ opener: from = null } = {}) {
  closeArmyList();
  const army = loadStoredArmy();
  if (!army) return;
  opener = from;
  const el = document.createElement("div");
  el.id = "army-list";
  // under the rule sheet a chip opens (z-50), over the page
  el.className =
    "fixed inset-0 z-40 flex items-end sm:items-center justify-center";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "army-list-title");
  el.innerHTML = sheetHtml(army);
  document.body.appendChild(el);

  el.querySelector("[data-close]")?.addEventListener("click", closeArmyList);
  el.querySelector("#army-list-close")?.addEventListener(
    "click",
    closeArmyList,
  );
  const search = /** @type {HTMLInputElement} */ (
    el.querySelector("#army-list-search")
  );
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    el.querySelectorAll("[data-army-list-unit]").forEach((card) => {
      /** @type {HTMLElement} */ (card).hidden =
        q !== "" && !card.textContent.toLowerCase().includes(q);
    });
    el.querySelectorAll("[data-army-list-section]").forEach((s) => {
      /** @type {HTMLElement} */ (s).hidden = ![
        ...s.querySelectorAll("[data-army-list-unit]"),
      ].some((c) => !(/** @type {HTMLElement} */ (c).hidden));
    });
  });
  onKey = (e) => {
    // Escape closes the rule sheet first, if one is open over the list
    if (e.key === "Escape" && !document.getElementById("info-sheet"))
      closeArmyList();
  };
  // before the rule sheet's own handler (capture), so Escape on an open
  // rule closes just that
  document.addEventListener("keydown", onKey, true);
  /** @type {HTMLElement} */ (el.querySelector("#army-list-close")).focus();
}

function closeArmyList() {
  document.getElementById("army-list")?.remove();
  if (onKey) document.removeEventListener("keydown", onKey, true);
  onKey = null;
  opener?.focus?.();
  opener = null;
}
