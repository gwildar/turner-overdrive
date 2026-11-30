import { panel } from "./panel.js";
import { renderMiscastTable } from "./miscast.js";
import { renderSpellLines } from "./combat-spells.js";
import { renderCasualtyControls } from "./losses.js";
import {
  getStepInfo,
  unitChips,
  cover,
  chipsForNames,
  plainChip,
  chipsHtml,
  renderChip,
  registerChip,
  ruleIcon,
} from "./chips.js";
import { armyLosses, casualtiesOf } from "./casualties.js";
import { hasRule } from "../helpers.js";
import { findRule } from "../data/special-rules.js";
import { unitLabel, plainLabel } from "../utils/unit-name.js";
import {
  HAND_WEAPON,
  buildMountWeaponTags,
  weaponPoisonTags,
  mergeTagParts,
  buildCombatEntries,
  buildCombatLeadershipData,
  buildDefensiveStatsEntries,
} from "./combat-data.js";
import { roleTags, roleIcons } from "../utils/roles.js";
import { effectLines, effectsOn, unitEffectLines } from "./effects.js";
import { wizardryLine } from "../utils/wizardry.js";

/**
 * @param {string} ap
 * @param {number} mod
 * @returns {string}
 */
function applyApMod(ap, mod) {
  if (!mod) return ap;
  if (!ap || ap === "—") return `${mod}`;
  const result = parseInt(ap, 10) + mod;
  return result >= 0 ? "—" : `${result}`;
}

/**
 * @param {string} baseS
 * @param {string} weaponS
 * @returns {string}
 */
function mergeStrength(baseS, weaponS) {
  if (!weaponS) return `${baseS}`;
  if (weaponS === "S") return `${baseS}`;
  const mod = weaponS.match(/^S([+-]\d+)$/);
  if (mod) return `${parseInt(baseS) + parseInt(mod[1])}`;
  return weaponS;
}

// Rules already represented visually (tags, stats) — stripped from the rules text line
const REDUNDANT_RULE_PATTERNS = [
  { pattern: /^Extra Attacks\s*\(/i, condition: (w) => w.attacks },
  { pattern: /^Magical Attacks/i },
  {
    pattern: /^Poisoned Attacks/i,
    condition: (w) => w.rules?.some((r) => /^Poisoned Attacks/i.test(r)),
  },
];

/**
 * A weapon's rules as a line of text, without those its tags already show
 * @param {string[]} rules
 * @param {import("../types").CombatWeapon | import("../types").ResolvedWeapon} w
 * @returns {string}
 */
function stripRedundantRules(rules, w) {
  if (!rules?.length) return "";
  return rules
    .filter((r) => {
      for (const { pattern, condition } of REDUNDANT_RULE_PATTERNS) {
        if ((!condition || condition(w)) && pattern.test(r)) return false;
      }
      return true;
    })
    .join(", ");
}

// Builds a plain descriptor for one weapon row — no HTML yet
/** The card's model's Wounds left, while its weapon rows are built */
/** @type {number | null} */
let woundsLeft = null;

function buildWeaponRow(i, ws, s, attacks, weapon, label, tags, apMod = 0) {
  return {
    i,
    ws,
    displayS: mergeStrength(s, weapon.s),
    // a War Hydra's Serrated Maws: as many attacks as it has Wounds left
    displayA:
      weapon.attacksFrom === "wounds" && woundsLeft != null
        ? `${woundsLeft}`
        : weapon.attacks
          ? `${attacks}${weapon.attacks}`
          : `${attacks}`,
    label: label || null,
    name: weapon.name,
    ap: applyApMod(weapon.ap, apMod),
    rules: stripRedundantRules(weapon.rules, weapon),
    tags,
  };
}

/**
 * A combat weapon's rules: on a chip step, the ones the app knows are
 * chips that open (Armour Bane, Multiple Wounds), as on shooting cards;
 * notes ("Charge turn only") stay as text
 * @param {string} rules - "Armour Bane (1), Charge turn only"
 */
function weaponRulesLine(rules) {
  if (!getStepInfo())
    return `<span class="text-wh-muted text-[9px]">${rules}</span>`;
  // split on commas outside brackets ("Multiple Wounds (D3, …)" stays whole)
  const parts = rules
    .split(/[,.]\s+(?![^()]*\))/)
    .map((p) => p.trim().replace(/\.$/, ""))
    .filter(Boolean);
  const chips = [];
  const notes = [];
  for (const part of parts) {
    const chip = plainChip(part, "");
    if (chip) chips.push(renderChip({ ...chip, name: part }));
    else notes.push(part);
  }
  return `<span class="inline-flex flex-wrap items-center gap-1 mt-0.5">${chips.join("")}${
    notes.length
      ? `<span class="text-wh-muted text-[10px]">${notes.join(", ")}</span>`
      : ""
  }</span>`;
}

// Renders a row descriptor as a <tbody class="text-xs"> containing one or two <tr>s.
// Each weapon gets its own tbody so querySelectorAll(".text-xs") still finds individual
// weapon lines (tests depend on this isolation).
function renderWeaponRow(row) {
  const inlineTags =
    typeof row.tags === "object" && row.tags !== null
      ? row.tags.inline || ""
      : row.tags || "";
  const subParts = [
    typeof row.tags === "object" && row.tags !== null ? row.tags.sub || "" : "",
    row.rules ? weaponRulesLine(row.rules) : "",
  ].filter(Boolean);

  return `
    <tbody class="text-xs">
      <tr class="align-baseline ${subParts.length === 0 ? "border-b border-wh-border/80" : ""}">
        <td class="w-8 pl-1 pr-1 text-wh-phase-combat font-mono whitespace-nowrap">I${row.i}</td>
        <td class="w-12 pl-1 pr-1 text-wh-phase-combat font-mono whitespace-nowrap">A${row.displayA}</td>
        <td class="w-10 pl-1 pr-1 text-wh-muted font-mono whitespace-nowrap">WS${row.ws}</td>
        <td class="w-8 pl-1 pr-1 text-wh-muted font-mono whitespace-nowrap">S${row.displayS}</td>
        <td class="w-10 pl-1 pr-2 font-mono text-wh-muted whitespace-nowrap">${row.ap !== "—" ? `AP${row.ap}` : "-"}</td>
        <td class="pl-1">
          <span class="text-wh-text">${row.name}</span>
          ${inlineTags}
        </td>
      </tr>
      ${subParts.length > 0 ? `<tr class="border-b border-wh-border/80"><td colspan="6" class="pl-1 pb-1">${subParts.join("")}</td></tr>` : ""}
    </tbody>
  `;
}

function renderWeaponTable(rows) {
  if (rows.length === 0) return "";
  let html = "";
  let currentLabel = undefined;
  for (const row of rows) {
    if (row.label !== currentLabel) {
      currentLabel = row.label;
      if (row.label) {
        html += `<tbody><tr><td colspan="6" class="pl-1 pt-1.5 text-[11px] text-wh-accent-dim">${row.label}</td></tr></tbody>`;
      }
    }
    html += renderWeaponRow(row);
  }
  return `<table class="w-full mt-1 border-collapse table-fixed">
    <colgroup>
      <col class="w-8">
      <col class="w-12">
      <col class="w-10">
      <col class="w-8">
      <col class="w-10">
      <col>
    </colgroup>
    ${html}</table>`;
}

// Collects all weapon row descriptors for a full unit entry
/**
 * @param {import("../types").CombatCard} r
 */
function collectWeaponRows(r) {
  // the model's Wounds left (Serrated Maws attack once per Wound)
  woundsLeft =
    r.casualties?.kind === "wounds"
      ? r.casualties.max - r.casualties.lost
      : parseInt(String(r.w)) || null;
  const rows = [];
  const apMod = r.apMod || 0;

  // Champions
  for (const ch of r.champions || []) {
    const tags = ch.tags !== null ? ch.tags : r.riderTags;
    for (const w of ch.weapons) {
      rows.push(
        buildWeaponRow(ch.i, ch.ws, ch.s, ch.a, w, ch.name, tags, apMod),
      );
    }
  }

  // Rider weapons (with reserved/remaining A-budget)
  {
    const reserved = r.riderWeapons.filter((w) => w.reservedAttacks);
    const remaining = r.riderWeapons.filter((w) => !w.reservedAttacks);
    const totalA = parseInt(r.riderA) || 0;
    const reservedCount = reserved.reduce(
      (sum, w) => sum + w.reservedAttacks,
      0,
    );
    const freeA = Math.max(totalA - reservedCount, 0);
    const mainA = reserved.length > 0 ? `${freeA}/${r.riderA}` : r.riderA;
    for (const w of remaining) {
      rows.push(
        buildWeaponRow(
          r.riderI,
          r.riderWS,
          r.riderS,
          mainA,
          w,
          r.riderName,
          mergeTagParts(r.riderTags, weaponPoisonTags(w)),
          apMod,
        ),
      );
    }
    for (const w of reserved) {
      rows.push(
        buildWeaponRow(
          r.riderI,
          r.riderWS,
          r.riderS,
          w.reservedAttacks,
          w,
          r.riderName,
          mergeTagParts(r.riderTags, weaponPoisonTags(w)),
          apMod,
        ),
      );
    }
  }

  // Crew (with reserved/remaining A-budget split)
  for (const c of r.crew) {
    const weapons = c.weapons.length > 0 ? c.weapons : [HAND_WEAPON];
    const reserved = weapons.filter((w) => w.reservedAttacks);
    const remaining = weapons.filter((w) => !w.reservedAttacks);
    if (reserved.length === 0) {
      for (const w of weapons) {
        rows.push(
          buildWeaponRow(
            c.i,
            c.ws,
            c.s,
            c.a,
            w,
            c.name,
            weaponPoisonTags(w),
            apMod,
          ),
        );
      }
    } else {
      const totalA = parseInt(String(c.a)) || 0;
      const reservedCount = reserved.reduce(
        (sum, w) => sum + w.reservedAttacks,
        0,
      );
      const freeA = Math.max(totalA - reservedCount, 0);
      for (const w of remaining) {
        rows.push(
          buildWeaponRow(
            c.i,
            c.ws,
            c.s,
            remaining.length === 1 ? freeA : "?",
            w,
            c.name,
            weaponPoisonTags(w),
            apMod,
          ),
        );
      }
      for (const w of reserved) {
        rows.push(
          buildWeaponRow(
            c.i,
            c.ws,
            c.s,
            w.reservedAttacks,
            w,
            c.name,
            weaponPoisonTags(w),
            apMod,
          ),
        );
      }
    }
  }

  // Detachments
  for (const d of r.detachments || []) {
    const weapons = d.weapons.length > 0 ? d.weapons : [HAND_WEAPON];
    for (const w of weapons) {
      rows.push(buildWeaponRow(d.i, d.ws, d.s, d.a, w, d.name, null, apMod));
    }
  }

  // Mount weapons (with A-budget)
  if (r.mountWeapons.length > 0) {
    const mountI = r.mountI || r.riderI;
    const mountWS = r.mountWS || r.riderWS;
    const totalA = parseInt(String(r.mountA)) || 0;
    const reserved = r.mountWeapons.filter((w) => w.reservedAttacks);
    const remaining = r.mountWeapons.filter((w) => !w.reservedAttacks);
    const reservedCount = reserved.reduce(
      (sum, w) => sum + w.reservedAttacks,
      0,
    );
    const freeA = Math.max(totalA - reservedCount, 0);
    for (const w of remaining) {
      rows.push(
        buildWeaponRow(
          mountI,
          mountWS,
          r.mountS,
          remaining.length === 1 ? freeA : "?",
          w,
          r.mountName,
          buildMountWeaponTags(w),
          apMod,
        ),
      );
    }
    for (const w of reserved) {
      rows.push(
        buildWeaponRow(
          mountI,
          mountWS,
          r.mountS,
          w.reservedAttacks,
          w,
          r.mountName,
          buildMountWeaponTags(w),
          apMod,
        ),
      );
    }
  } else if (r.mountA) {
    // Mount has attacks but no weapon list — synthesise a row
    const syntheticWeapon = {
      name: r.mountName || "Mount",
      s: "",
      ap: "—",
      rules: r.mountArmourBane ? [`Armour Bane (${r.mountArmourBane})`] : [],
    };
    rows.push(
      buildWeaponRow(
        r.mountI || r.riderI,
        r.mountWS || r.riderWS,
        r.mountS,
        r.mountA,
        syntheticWeapon,
        null,
        null,
        apMod,
      ),
    );
  }

  return rows;
}

// Collects weapon row descriptors for an assigned character profile
/**
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {number} [apMod]
 */
function collectCharWeaponRows(ch, apMod = 0) {
  const rows = [];

  // Rider weapons — use ch.a for all (no reserved split for character profiles)
  for (const w of ch.weapons) {
    rows.push(buildWeaponRow(ch.i, ch.ws, ch.s, ch.a, w, null, ch.tags, apMod));
  }

  // Mount weapons (with A-budget)
  if (ch.mountWeapons?.length > 0) {
    const mountI = ch.mountI || ch.i;
    const mountWS = ch.mountWS || ch.ws;
    const totalA = parseInt(String(ch.mountA)) || 0;
    const reserved = ch.mountWeapons.filter((w) => w.reservedAttacks);
    const remaining = ch.mountWeapons.filter((w) => !w.reservedAttacks);
    const reservedCount = reserved.reduce(
      (sum, w) => sum + w.reservedAttacks,
      0,
    );
    const freeA = Math.max(totalA - reservedCount, 0);
    for (const w of remaining) {
      rows.push(
        buildWeaponRow(
          mountI,
          mountWS,
          ch.mountS,
          remaining.length === 1 ? freeA : "?",
          w,
          ch.mountName,
          buildMountWeaponTags(w),
          apMod,
        ),
      );
    }
    for (const w of reserved) {
      rows.push(
        buildWeaponRow(
          mountI,
          mountWS,
          ch.mountS,
          w.reservedAttacks,
          w,
          ch.mountName,
          buildMountWeaponTags(w),
          apMod,
        ),
      );
    }
  } else if (ch.mountA) {
    const syntheticWeapon = {
      name: ch.mountName || "Mount",
      s: "",
      ap: "—",
      rules: [],
    };
    rows.push(
      buildWeaponRow(
        ch.mountI || ch.i,
        ch.mountWS || ch.ws,
        ch.mountS,
        ch.mountA,
        syntheticWeapon,
        null,
        null,
        apMod,
      ),
    );
  }

  // Crew (ridden monsters/chariots with crew profiles)
  for (const c of ch.crew || []) {
    const weapons = c.weapons?.length > 0 ? c.weapons : [HAND_WEAPON];
    for (const w of weapons) {
      rows.push(buildWeaponRow(c.i, c.ws, c.s, c.a, w, c.name, null, apMod));
    }
  }

  return rows;
}

/**
 * One-use items (Charmed Shield…) listed on a card
 * @param {import("../types").ResolvedMagicItem[]} [items]
 * @returns {string}
 */
function renderSingleUseItems(items = []) {
  if (items.length === 0) return "";
  // on a chip step the name opens the item
  const name = (item) => {
    const chip = getStepInfo() ? plainChip(item.name, "") : null;
    return chip
      ? renderChip({ ...chip, name: `\u{1F6E1} ${item.name}` })
      : `<span class="text-wh-accent">\u{1F6E1} ${item.name}</span>`;
  };
  return `<div class="mt-1">${items.map((item) => `<div class="text-xs">${name(item)}${item.singleUseWard ? ` <span class="text-purple-400 font-mono">\u{1F52E}Ward:${item.singleUseWard}</span>` : ""} <span class="text-wh-muted">(single use)</span></div>`).join("")}</div>`;
}

/**
 * "+2 ▸ +5": the base value struck through, then the value with ranks. Just
 * the value when ranks don't change it.
 * @param {string} base
 * @param {string} withRanks
 */
function baseToModified(base, withRanks) {
  if (withRanks === base) return base;
  return `<span class="line-through opacity-60">${base}</span><span class="opacity-60 text-[9px] mx-0.5">▸</span>${withRanks}`;
}

const PILL =
  "shrink-0 rounded-full border px-2 py-px font-mono text-xs whitespace-nowrap";
const PILL_LABEL = "text-[9px] uppercase tracking-wide mr-1 opacity-80";

/**
 * The combat result pill and a musician, beside Leadership: the static
 * bonus, and with the unit's Rank Bonus when it has one
 * @param {import("../types").CombatCard} card
 */
function combatResultBadges(card) {
  const cr = card.combatResult;
  if (!cr) return "";
  const ranks = card.formation?.bonus ?? 0;
  const lance = card.formation?.lanceBonus ?? 0;
  const parts = [
    ...cr.bonuses,
    ...(ranks ? [`Ranks +${ranks}`] : []),
    ...(lance ? ["Lance +1"] : []),
  ];
  const withRanks = cr.total + ranks + lance;
  const pill =
    withRanks > 0
      ? `<span class="${PILL} border-wh-phase-combat/40 bg-wh-phase-combat/10 text-wh-phase-combat" title="Combat result: ${parts.join(", ")}"><span class="${PILL_LABEL}">CR</span>${baseToModified(`+${cr.total}`, `+${withRanks}`)}</span>`
      : "";
  const musician = cr.musician
    ? `<span class="shrink-0 text-sm">${ruleIcon("Onwards to Victory!", "\u{1F3BA}", "Musician: Onwards to Victory! (+1 combat result in a draw)")}</span>`
    : "";
  return pill + musician;
}

/**
 * A unit's Leadership to rally: a musician's Steadying Rhythm adds +1 (to
 * 10). Warband doesn't help: it never applies whilst fleeing.
 * @param {import("../types").LeadershipRow} r
 */
function rallyLeadership(r) {
  const ld = parseInt(r.ld);
  const withMusician =
    r.hasMusician && ld < 10 ? String(Math.min(10, ld + 1)) : null;
  return `<span class="flex items-center gap-2 shrink-0">${r.hasMusician ? `<span class="text-sm">${ruleIcon("Steadying Rhythm", "\u{1F3BA}", "Musician: Steadying Rhythm (+1 Ld to rally)", plainLabel(r))}</span>` : ""}${leadershipPill(r.ld, withMusician, withMusician ? "Leadership to rally (musician's Steadying Rhythm: +1)" : "Leadership")}</span>`;
}

/**
 * The Leadership pill: base, and with ranks (Warband) when they raise it
 * @param {string} ld
 * @param {string | null} [withRanks]
 * @param {string} [title]
 */
function leadershipPill(ld, withRanks = null, title = "Leadership") {
  return `<span class="${PILL} border-wh-accent/40 bg-wh-accent/10 text-wh-accent" title="${title}"><span class="${PILL_LABEL} text-wh-accent-dim">Ld</span>${baseToModified(ld, withRanks ?? ld)}</span>`;
}

/**
 * T, W and defences; on unit cards, combat result and Leadership pills on
 * the right
 * @param {any} t
 * @param {any} w
 * @param {string | null} ld
 * @param {any} as_ - as_ avoids shadowing the reserved word 'as'
 * @param {any} mr
 * @param {any} ward
 * @param {any} regen
 * @param {import("../types").CombatCard | null} [card] - a unit's card
 * @param {{ line?: boolean }} [opts] - line: the rule under it
 */
function statRow(
  t,
  w,
  ld,
  as_,
  mr,
  ward,
  regen,
  card = null,
  { line = true } = {},
) {
  const ldTitle = card?.ldWithRanks
    ? "Leadership (Warband: + Rank Bonus; not for Restraint or an Impetuous charge test)"
    : "Leadership";
  const ldPill = ld ? leadershipPill(ld, card?.ldWithRanks, ldTitle) : "";
  return `<div class="flex items-center gap-2 flex-wrap mt-0.5 ${line ? "pb-1 border-b border-wh-border" : ""}">
      <span class="text-wh-text font-mono text-sm">T:${t}</span>
      <span class="text-wh-text font-mono text-sm">W:${w}</span>
      ${as_ ? `<span class="text-blue-400 font-mono text-xs">\u{1F6E1}️AS:${as_}</span>` : ""}
      ${mr ? `<span class="text-wh-phase-combat font-mono text-xs">✨MR:${mr}</span>` : ""}
      ${ward ? `<span class="text-purple-400 font-mono text-xs">\u{1F52E}Ward:${ward}</span>` : ""}
      ${regen ? `<span class="text-green-400 font-mono text-xs">\u{1F49A}Regen:${regen}</span>` : ""}
      <span class="ml-auto flex items-center gap-2">${card ? combatResultBadges(card) : ""}${ldPill}${card ? aidIcons(card) : ""}</span>
    </div>`;
}

/**
 * A unit's ranks on its combat card: formation and Rank Bonus, models
 * lost, and whether it's Disrupted this combat
 * @param {import("../types").CombatCard} card
 */
function renderRanksRow(card) {
  const f = card.formation;
  if (!f) return "";
  const rankText = f.disrupted
    ? `Disrupted: no Rank Bonus`
    : f.mode === "lance"
      ? `Lance ${f.rankSizes.join("·")} · Ranks +${f.bonus}${f.lanceBonus ? " · Lance +1" : ""}`
      : `${f.blunted ? "Blunted: " : ""}${f.width} wide × ${f.ranks} · Ranks +${f.bonus}`;
  const toggle = (attr, label, pressed, extra = "") =>
    `<button type="button" ${attr} ${extra} aria-pressed="${pressed}"
        class="px-2 h-6 rounded border text-[11px] ${pressed ? "border-wh-red text-wh-red bg-wh-red/10" : "border-wh-border text-wh-muted hover:border-wh-accent"}">${label}</button>`;
  const toggles = [
    // a Lance that's flanked or fails to make contact is blunted
    f.canLance && (f.mode === "lance" || f.blunted)
      ? toggle(
          `data-blunted-unit="${card.unitId}"`,
          "Blunted",
          f.blunted,
          `data-reform-width="${f.completeRanks}" title="Reforms into Close Order, ${f.completeRanks} wide"`,
        )
      : "",
    f.mode === "ranks"
      ? toggle(`data-disrupted-unit="${card.unitId}"`, "Disrupted", f.disrupted)
      : "",
  ].join("");
  const warning =
    !f.disrupted && f.casualtiesBeforeDrop === 0
      ? `<div class="text-[10px] text-wh-phase-combat mt-0.5">Next casualty loses a rank</div>`
      : "";
  return `
    <div class="flex items-center gap-2 flex-wrap mt-1 text-xs text-wh-muted">
      <span class="font-mono">${rankText}</span>
      <span class="ml-auto flex gap-1">${toggles}</span>
    </div>${warning}`;
}

/**
 * @param {import("../types").CombatCard} r
 * @returns {string}
 */
function renderUnitWeapons(r) {
  const rows = collectWeaponRows(r);
  const stomp =
    r.stomp || r.impactHits
      ? `<div class="text-xs text-wh-phase-combat mt-0.5">${r.impactHits ? `\u{1F4A5} Impact ${r.impactHits}` : ""}${r.stomp && r.impactHits ? " | " : ""}${r.stomp ? `\u{1F9B6} Stomp ${r.stomp}` : ""}</div>`
      : "";
  return renderWeaponTable(rows) + stomp;
}

/**
 * @param {string[]} rules
 * @returns {string}
 */
function renderCombatRulesHtml(rules, chips = null) {
  if (chips) return chips;
  return rules.length > 0
    ? `<div class="text-xs text-wh-accent mt-0.5">${rules.join(", ")}</div>`
    : "";
}

/**
 * On a chip step (your Choose & Fight): a model's rules and items as chips,
 * plus any other rule it has at this step; null elsewhere (plain text)
 * @param {string | undefined} hostId - the card's unit
 * @param {string} owner - the unit or joined character's name
 * @param {string[]} ruleNames
 * @param {string[]} itemNames
 * @param {string[]} [ownLines] - items with a line of their own (single use)
 */
function cardChips(
  hostId,
  owner,
  ruleNames,
  itemNames,
  ownLines = [],
  label = owner,
) {
  const info = getStepInfo();
  if (!info || !hostId) return null;
  cover(hostId);
  const mine = (info.get(hostId) ?? []).filter((c) => c.units.includes(owner));
  const named = chipsForNames(mine, [...ruleNames, ...itemNames], (name) =>
    plainChip(name, owner, label),
  );
  const shown = new Set(named.map((c) => c.key));
  // and the rest: its banners and magic weapons (shown in their own blocks,
  // their effects here), other rules at this step
  const others = mine.filter(
    (c) => !shown.has(c.key) && !ownLines.includes(c.name),
  );
  return chipsHtml([...named, ...others]);
}

/**
 * @param {import("../types").CombatCard} r
 * @returns {string}
 */
function renderBanners(r) {
  return (r.bannerNames || [])
    .map((name) => {
      const label = r.bannerLabels?.[name];
      const modHtml = label
        ? `<span class="text-[10px] text-wh-accent-dim ml-2">${label}</span>`
        : "";
      return `<div class="text-xs mt-0.5 pl-2 border-l-2 border-wh-accent bg-wh-accent/8"><span class="text-[11px] text-wh-accent-dim mr-1">Banner:</span><span class="text-wh-accent">${name}</span>${modHtml}</div>`;
    })
    .join("");
}

/**
 * @param {import("../types").CombatCard} r
 * @returns {string}
 */
function renderFooter(r) {
  const bannerNameSet = new Set(r.bannerNames || []);
  return [
    (r.conditionalStrengthMods || [])
      .filter((m) => !bannerNameSet.has(m.source))
      .map((m) => `<div class="text-[10px] text-wh-muted">* ${m.source}</div>`)
      .join(""),
    // on a chip step the items are chips with the rules
    r.itemNames.length > 0 && !getStepInfo()
      ? `<div class="text-xs text-wh-muted mt-0.5">${r.itemNames.join(", ")}</div>`
      : "",
  ].join("");
}

/**
 * Assailment spells a model can cast, under it on its card: a Wizard's
 * chosen spells, and bound spells with their Power Level and item
 * @param {import("../types").CombatSpell[]} [spells]
 */
function renderSpells(spells = [], extras = [], unitId = "") {
  if (spells.length === 0) return "";
  const wizardry = wizardryLine(cardUnits.get(unitId) ?? {});
  // a Wizard's own spells can miscast: the table under them, folded away
  const wizard = spells.some((s) => !s.bound);
  return `
    <div class="mt-1 space-y-0.5" data-combat-spells>
      ${wizardry ? `<div>${wizardry}</div>` : ""}
      ${renderSpellLines(spells, extras)}
      ${wizard ? renderMiscastTable({ compact: true }) : ""}
    </div>`;
}

/**
 * Bretonnia: the unit's Blessing of the Lady, as a toggle. Having it:
 * tap when it's lost (it fled, or a character refused a challenge). Lost:
 * tap to undo. Exiles, not yet earned: tap when it's earned (Reclaimed
 * Glory: an overrun, catching a fleeing enemy, or a challenge won).
 * @param {import("../types").BlessingState | null | undefined} blessing
 * @param {string} [unitId]
 */
function renderBlessing(blessing, unitId) {
  if (!blessing || !unitId) return "";
  const action = blessing.has ? "lose" : blessing.lost ? "restore" : "gain";
  const title = {
    lose: "Tap when lost: the unit flees, or a character refuses a challenge",
    restore: "Lost. Tap to undo",
    gain: "Reclaimed Glory: tap when earned (an overrun, contact with a fleeing enemy in a charge or pursuit, or a character killing an enemy character in a challenge)",
  }[action];
  const look = blessing.has
    ? "border-purple-400/60 text-purple-300 bg-purple-400/10"
    : blessing.lost
      ? "border-wh-border text-wh-muted line-through"
      : "border-dashed border-wh-border text-wh-muted";
  const note = blessing.lost
    ? "lost"
    : !blessing.has
      ? "not yet earned (Reclaimed Glory)"
      : "";
  return `
    <div class="flex items-center gap-2 mt-1 text-xs text-wh-muted">
      <button type="button" data-blessing-unit="${unitId}" data-blessing-action="${action}" aria-pressed="${blessing.has}"
        class="px-2 h-6 rounded border text-[11px] ${look}" title="${title}">\u271D Blessing of the Lady</button>
      ${note ? `<span class="text-[10px]">${note}</span>` : ""}
    </div>`;
}

/**
 * A single model's Wounds once it has lost some: "1/3" (a war machine's
 * crew's, in combat)
 * @param {any} w
 * @param {import("../types").Casualties} [c]
 */
function woundsLabel(w, c) {
  // a war machine fights with its crew's profile: their Wounds
  const { left, max, lost } = c?.crew ?? c ?? {};
  if (c?.kind !== "wounds" || !lost) return w;
  return `<span class="text-wh-red">${left}</span><span class="text-wh-muted">/${max}</span>`;
}

/**
 * A joined character's section on its unit's card
 * @param {import("../types").JoinedCharacterProfile} ch
 * @param {number} apMod
 * @returns {string}
 */
function renderJoinedCharacter(ch, apMod, hostId) {
  return `
    <div class="joined-section mt-2 border-t-2 border-wh-text/40 pt-1.5 ${roleEdge(ch.id)}">
      <div class="flex justify-between items-center">
        <div class="text-sm font-semibold text-wh-text">${ch.name}${roleTagsFor(ch.id)}</div>
        <div class="text-[9px] text-wh-muted font-mono">${ch.points}pts</div>
      </div>
      ${statRow(ch.t, woundsLabel(ch.w, ch.casualties), ch.ld, ch.as, ch.mr, ch.ward, ch.regen)}
      ${aidLines(ch.id)}
      ${effectLines(effectsOn([ch.id]))}
      ${renderBlessing(ch.blessing, ch.id)}
      ${ch.casualties && ch.id ? renderCasualtyControls(ch.id, ch.casualties, { character: true }) : ""}
      ${renderWeaponTable(collectCharWeaponRows(ch, apMod))}
      ${ch.impactHits ? `<div class="text-xs text-wh-phase-combat mt-0.5">💥 Impact ${ch.impactHits}</div>` : ""}
      ${renderCombatRulesHtml(
        ch.combatRules,
        cardChips(
          hostId,
          ch.name,
          ch.combatRules,
          ch.itemNames || [],
          (ch.singleUseItems || []).map((i) => i.name),
        ),
      )}
      ${renderSpells(ch.spells, ch.castingExtras, ch.id)}
      ${renderSingleUseItems(ch.singleUseItems)}
      ${ch.itemNames?.length > 0 && !getStepInfo() ? `<div class="text-xs text-wh-muted mt-0.5">${ch.itemNames.join(", ")}</div>` : ""}
    </div>`;
}

/**
 * One unit's combat card: name, points and Unit Strength; its defences
 * and banners; its weapons and rules; then any joined characters, each
 * with their own section (the unit's part is then labelled with its name).
 * @param {import("../types").CombatCard} r
 * @returns {string}
 */
function renderCombatCard(r) {
  const joined = r.assignedCharProfiles || [];
  const defences = `
    ${statRow(r.t, woundsLabel(r.w, r.casualties), r.ld, r.as, r.mr, r.ward, r.regen, r)}
    ${aidLines(r.unitId)}
    ${effectLines(effectsOn([r.unitId]))}
    ${renderBlessing(r.blessing, r.unitId)}
    ${r.casualties && r.unitId ? renderCasualtyControls(r.unitId, r.casualties, { context: "combat" }) : ""}
    ${renderRanksRow(r)}
    ${renderBanners(r)}`;
  const weapons = `
    ${renderUnitWeapons(r)}
    ${renderCombatRulesHtml(
      r.combatRules,
      cardChips(
        r.unitId,
        r.unitName,
        r.combatRules,
        r.itemNames,
        (r.singleUseItems || []).map((i) => i.name),
        plainLabel({
          name: r.unitName,
          strength: r.strength,
          customName: r.customName,
        }),
      ),
    )}
    ${renderSpells(r.spells, r.castingExtras, r.unitId)}`;
  // a unit with no models left fades; its joined characters fight on
  const fade = r.casualties?.destroyed ? "opacity-60" : "";
  const body =
    joined.length === 0
      ? `${defences}
         ${renderSingleUseItems(r.singleUseItems)}
         <div class="mt-1">${weapons}${renderFooter(r)}</div>`
      : `${renderSingleUseItems(r.singleUseItems)}
         <div class="mt-1">
           <div class="${fade}">
             ${defences}
             ${weapons}
           </div>
           ${joined.map((ch) => renderJoinedCharacter(ch, r.apMod, r.unitId)).join("")}
           ${renderFooter(r)}
         </div>`;
  return `
    <div class="p-2 rounded bg-wh-card ${joined.length === 0 ? fade : ""} ${roleEdge(r.unitId)}">
      <div class="flex justify-between items-start ${joined.length ? fade : ""}">
        <div class="text-wh-text font-semibold text-sm">${unitLabel({ name: r.unitName, strength: r.strength, merged: r.merged, mount: r.mount, customName: r.customName })}${roleTagsFor(r.unitId)}</div>
        <div class="text-right shrink-0 ml-2">
          <div class="text-wh-muted text-[10px] font-mono">${r.points}pts</div>
          <div class="text-wh-muted text-[10px] font-mono">US:${r.unitStrength}</div>
        </div>
      </div>
      ${body}
    </div>`;
}

/**
 * The General's Inspiring Presence and the Battle Standard's Hold Your
 * Ground for this render: chips on their cards, icons by every card's Ld.
 * Gone while the General or BSB is dead or fleeing.
 * @type {{ general: { ld: number | null, name: string, range: number, chip: import("./chips.js").Chip, id: string } | null,
 *   bsb: { name: string, range: number, chip: import("./chips.js").Chip, id: string } | null,
 *   levies: Set<string>,
 *   vow: { ids: Set<string>, ld: number | null, peasants: Set<string> },
 *   troll?: { id: string, name: string, ld: number, rule: string } | null }}
 */
let aids = {
  general: null,
  bsb: null,
  levies: new Set(),
  vow: { ids: new Set(), ld: null, peasants: new Set() },
};

/** Troll units (by name), which may use a Troll Hag's or Ogdruz's Ld */
let trollUnits = new Set();
/** @param {import("../types").Army} army */
const trollUnitIds = (army) =>
  new Set(army.units.filter((u) => /troll/i.test(u.name)).map((u) => u.id));

/** Characters whose Ld Troll units may use: [rule id, rule name] */
const TROLL_LD_RULES = [
  ["motherly love", "Motherly Love"],
  ["da troll calla", "Da Troll Calla"],
];

/** The vows whose bearer's Ld peasants may use (Peasantry) */
const VOWS = ["the knights vow", "the questing vow", "the grail vow"];

/** A knight's great helm, for the vows (no emoji fits) */
const HELM = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" class="inline-block align-[-2px]"><path fill="currentColor" d="M3 6.5C3 3.5 5.2 1.5 8 1.5s5 2 5 5V14a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 3 14V6.5Zm1.5 1.5v1.2h7V8h-7Zm3 2.4V13h1v-2.6h-1Z"/></svg>`;

/**
 * The helm after a vow-bearer's name: opens their vow
 * @param {import("../types").Unit} unit
 */
function vowIcon(unit) {
  const vow = VOWS.find((v) => hasRule(unit, v));
  if (!vow) return "";
  const name =
    vow === "the knights vow"
      ? "The Knight's Vow"
      : vow === "the questing vow"
        ? "The Questing Vow"
        : "The Grail Vow";
  return `<span class="ml-1 text-wh-accent">${ruleIcon(name, HELM, `${name}: peasants within 6" may use this model's Ld`, plainLabel(unit))}</span>`;
}

/** The General's and BSB's ids (alive or not), for their tags and edges */
/** @type {{ general: string, bsb: string, wizards: Set<string> }} */
let roles = { general: "", bsb: "", wizards: new Set() };

/**
 * GENERAL / BSB tags for a name
 * @param {string} id
 */
function roleTagsFor(id) {
  if (!id) return "";
  const unit = cardUnits.get(id);
  return (
    roleTags({
      isGeneral: id === roles.general,
      isBSB: id === roles.bsb,
      isCaster: roles.wizards.has(id),
    }) + (unit ? vowIcon(unit) : "")
  );
}

/** The army's units by id, for the cards being drawn (their vows) */
/** @type {Map<string, import("../types").Unit>} */
let cardUnits = new Map();

/**
 * What the General or BSB gives, under their stats (taps open the rule);
 * nothing while they're dead or fleeing
 * @param {string} id
 */
function aidLines(id) {
  const line = (chip, icon, colour, text) => {
    registerChip(chip);
    return `<button type="button" data-info="${chip.key}" class="block w-full text-left text-xs mt-1 hover:brightness-125">${icon} <span class="font-semibold ${colour}">${chip.name}:</span> <span class="text-wh-muted">${text}</span></button>`;
  };
  const { general, bsb } = aids;
  return [
    general && general.id === id
      ? line(
          general.chip,
          "\u{1F451}",
          "text-wh-accent",
          `units within ${general.range}" may use Ld ${general.ld ?? "—"}`,
        )
      : "",
    bsb && bsb.id === id
      ? line(
          bsb.chip,
          "\u{1F6A9}",
          "text-wh-red",
          `units within ${bsb.range}" may re-roll Break tests`,
        )
      : "",
  ].join("");
}

/**
 * A coloured left edge for a character (or a unit) with a role: gold for
 * the General, red for the BSB, purple for a Wizard (in that order)
 * @param {string} id
 */
function roleEdge(id) {
  if (!id) return "";
  if (id === roles.general) return "border-l-4 border-l-wh-accent pl-2";
  if (id === roles.bsb) return "border-l-4 border-l-wh-red pl-2";
  if (roles.wizards.has(id)) return "border-l-4 border-l-wh-magic pl-2";
  return "";
}

/** @param {import("../types").Army} army */
function computeAids(army) {
  const { general, generalLd, generalRange, bsb, bsbRange, rows } =
    buildCombatLeadershipData(army);
  const down = new Set(
    armyLosses(army)
      .rows.filter(({ c }) => c.destroyed || c.fleeing)
      .map(({ unit }) => unit.id),
  );
  const ld = parseInt(generalLd ?? "") || null;
  // Peasantry: the best Ld of a model with a Knight's, Questing or Grail
  // Vow that isn't fleeing (within 6" of the peasants)
  const vowed = army.units.filter((u) => VOWS.some((v) => hasRule(u, v)));
  const ldOf = new Map(rows.map((r) => [r.id, parseInt(r.ld) || 0]));
  const vowLd = Math.max(
    0,
    ...vowed.filter((u) => !down.has(u.id)).map((u) => ldOf.get(u.id) ?? 0),
  );
  return {
    vow: {
      ids: new Set(vowed.map((u) => u.id)),
      ld: vowLd || null,
      peasants: new Set(
        army.units.filter((u) => hasRule(u, "peasantry")).map((u) => u.id),
      ),
    },
    // Levies and Mercenaries can use neither the General's Ld nor the
    // Battle Standard
    levies: new Set(
      army.units
        .filter(
          (u) =>
            hasRule(u, "levies") ||
            // Hans von Löwenhacke as General: Mercenaries may use his
            // Inspiring Presence (Mercenary Commander)
            (hasRule(u, "mercenaries") &&
              !(general && hasRule(general, "mercenary commander"))),
        )
        .map((u) => u.id),
    ),
    // Troll units may use the Ld of a Troll Hag (Motherly Love) or Ogdruz
    // (Da Troll Calla) within Command range
    troll: (() => {
      const sources = army.units.filter(
        (u) => !down.has(u.id) && TROLL_LD_RULES.some(([id]) => hasRule(u, id)),
      );
      if (!sources.length) return null;
      const best = sources.reduce((a, b) =>
        (ldOf.get(b.id) ?? 0) > (ldOf.get(a.id) ?? 0) ? b : a,
      );
      const [, ruleName] =
        TROLL_LD_RULES.find(([id]) => hasRule(best, id)) ?? [];
      return {
        id: best.id,
        name: best.name,
        ld: ldOf.get(best.id) ?? 0,
        rule: ruleName,
      };
    })(),
    general:
      general && !down.has(general.id)
        ? {
            id: general.id,
            name: general.name,
            ld,
            range: generalRange,
            chip: {
              key: "aid:inspiring-presence",
              name: "Inspiring Presence",
              kind: /** @type {const} */ ("rule"),
              text: `Unless the General (${general.name}) is fleeing, friendly units within ${generalRange}" of them may use their Leadership${ld ? ` (${ld})` : ""} instead of their own (so rally your General first!).`,
              table: null,
              units: [general.name],
              inline: false,
            },
          }
        : null,
    bsb:
      bsb && !down.has(bsb.id)
        ? {
            id: bsb.id,
            name: bsb.name,
            range: bsbRange,
            chip: {
              key: "aid:hold-your-ground",
              // a Wight Lord's Wight Banner replaces Hold Your Ground
              name: hasRule(bsb, "wight banner")
                ? "Wight Banner"
                : "Hold Your Ground",
              kind: /** @type {const} */ ("rule"),
              text: hasRule(bsb, "wight banner")
                ? `${findRule("wight banner")?.description ?? ""} (${bsb.name}, within ${bsbRange}".)`
                : `Unless the Battle Standard Bearer (${bsb.name}) is fleeing, friendly units within ${bsbRange}" of them may re-roll the 2D6 for a Break test (the second roll stands), and re-roll any failed Panic or Rally test.`,
              table: null,
              units: [bsb.name],
              inline: false,
            },
          }
        : null,
  };
}

/**
 * 👑 and 🚩 by a card's Ld: the General's Ld if it's better than the
 * unit's own, and the Battle Standard's re-roll; each opens its rule
 * @param {import("../types").CombatCard} card
 */
function aidIcons(card) {
  // a card (unitId) or a Rally row (id)
  const id = card.unitId ?? /** @type {any} */ (card).id;
  // Levies: neither the General's Ld nor the Battle Standard (a vow's, yes)
  const levies = aids.levies?.has(id);
  const own = Math.max(
    parseInt(String(card.ld ?? "")) || 0,
    parseInt(String(card.ldWithRanks ?? "")) || 0,
  );
  const icon = (chip, label, title) => {
    registerChip(chip);
    return `<button type="button" data-info="${chip.key}" title="${title}" aria-label="${title}" class="font-mono text-xs text-wh-text hover:brightness-125">${label}</button>`;
  };
  const { general, bsb, vow, troll } = aids;
  return [
    // a Troll Hag's or Ogdruz's Ld, for Troll units, when it's better
    troll && troll.id !== id && trollUnits.has(id) && troll.ld > own
      ? `<span class="font-mono text-xs text-wh-text">${ruleIcon(troll.rule, `\u{1F9CC}${troll.ld}`, `${troll.rule}: Ld ${troll.ld} within Command range of ${troll.name}`)}</span>`
      : "",
    // Peasantry: a vow-bearer's Ld within 6", when it's better
    vow.peasants.has(id) && vow.ld && vow.ld > own
      ? `<span class="font-mono text-xs text-wh-accent">${ruleIcon("Peasantry", `${HELM}${vow.ld}`, `Peasantry: Ld ${vow.ld} within 6" of a Knight with a vow`)}</span>`
      : "",
    !levies && general?.ld && general.ld > own
      ? icon(
          general.chip,
          `\u{1F451}${general.ld}`,
          `Inspiring Presence: Ld ${general.ld} within ${general.range}" of ${general.name}`,
        )
      : "",
    !levies && bsb
      ? icon(
          bsb.chip,
          "\u{1F6A9}",
          `Hold Your Ground: re-roll Break tests within ${bsb.range}" of ${bsb.name}`,
        )
      : "",
  ].join("");
}

/**
 * The Combat Units panel: a card per unit, its spells under whoever casts
 * them (a Wizard's Miscast table under their spells)
 * @param {import("../types").Army} army
 */
export function renderCombatWeaponsContext(army) {
  aids = computeAids(army);
  trollUnits = trollUnitIds(army);
  cardUnits = new Map(army.units.map((u) => [u.id, u]));
  roles = {
    general: army.units.find((u) => u.isGeneral)?.id ?? "",
    bsb: army.units.find((u) => u.isBSB)?.id ?? "",
    // Wizards have a Level of Wizardry (not a Bastiladon's Bound spells)
    wizards: new Set(
      army.units
        .filter((u) => u.isCaster && u.wizardLevel !== null)
        .map((u) => u.id),
    ),
  };
  const rows = buildCombatEntries(army);
  if (rows.length === 0) return "";
  return panel(
    "combat",
    "Combat Units",
    `<div class="space-y-2">${rows.map(renderCombatCard).join("")}</div>`,
  );
}

/** @param {import("../types").Army} army */
/**
 * @param {import("../types").Army} army
 * @param {string} [title]
 * @param {{ unitList?: boolean, rally?: boolean }} [opts] - unitList false: only the
 *   General/BSB ranges (each combat card already shows its Ld)
 *   rally: a Rally list (a musician adds +1)
 */
export function renderCombatLeadershipContext(
  army,
  title = "Break Test",
  { unitList = true, rally = false } = {},
) {
  const { rows, general } = buildCombatLeadershipData(army);
  if (rows.length === 0) return "";
  if (!unitList && !general) return "";
  // the General's and BSB's aids by each Ld, as on the combat cards
  aids = computeAids(army);
  trollUnits = trollUnitIds(army);
  const unitById = new Map(army.units.map((u) => [u.id, u]));

  return panel(
    "phase",
    title,
    `
      <div class="space-y-1">
        ${(unitList ? rows : [])
          .map(
            (r) => `
          <div class="p-2 rounded bg-wh-card">
            <div class="flex justify-between items-center gap-2">
              <span class="text-wh-text text-sm">${unitLabel(r)}${roleIcons(unitById.get(r.id) ?? {})}${unitById.get(r.id) ? vowIcon(/** @type {any} */ (unitById.get(r.id))) : ""}</span>
              <span class="flex items-center gap-2 shrink-0">${rally ? rallyLeadership(r) : `<span class="text-wh-muted font-mono text-xs">Ld${r.ld}${r.ldAlt ? `<span class="text-wh-muted/60">/${r.ldAlt}</span>` : ""}</span>`}${aidIcons(/** @type {any} */ (r))}</span>
            </div>
            ${getStepInfo() && r.id ? unitChips(getStepInfo(), r.id) : ""}
            ${
              // a War Hydra regrows Wounds on Command: its Wounds lost
              rally &&
              unitById.get(r.id) &&
              hasRule(
                /** @type {any} */ (unitById.get(r.id)),
                "if one head is severed",
              )
                ? renderCasualtyControls(
                    r.id,
                    casualtiesOf(/** @type {any} */ (unitById.get(r.id))),
                    { context: "any" },
                  )
                : ""
            }
          </div>
        `,
          )
          .join("")}
      </div>
  `,
  );
}

/**
 * @param {import("../types").Army} army
 * @returns {string}
 */
export function renderDefensiveStatsContext(
  army,
  { intro = "Record casualties from their shooting and magic here." } = {},
) {
  const rows = buildDefensiveStatsEntries(army);
  if (rows.length === 0) return "";
  // the Ld aids by each row (👑, 🚩, a vow's helm, 🧌), as on the cards
  aids = computeAids(army);
  trollUnits = trollUnitIds(army);
  cardUnits = new Map(army.units.map((u) => [u.id, u]));
  const unitOf = (id) => cardUnits.get(id);

  // shot at: a war machine loses the machine's Wounds, not the crew's
  const machineWounds = (w, c) =>
    c?.kind === "wounds" && c.lost
      ? `<span class="text-wh-red">${c.max - c.lost}</span><span class="text-wh-muted">/${c.max}</span>`
      : w;

  return panel(
    "phase",
    "Your Units",
    `
      <p class="text-xs text-wh-muted mb-2">${intro}</p>
      <div class="space-y-1">
        ${rows
          .map(
            (r) => `
          <div class="p-2 rounded bg-wh-card">
            <div class="${r.casualties?.destroyed ? "opacity-60" : ""}">
            <div class="flex items-center gap-2 flex-wrap text-sm">
              <span class="text-wh-text font-semibold">${unitLabel(r)}${roleIcons(unitOf(r.id) ?? {})}${unitOf(r.id) ? vowIcon(/** @type {any} */ (unitOf(r.id))) : ""}</span>
              <span class="text-wh-muted font-mono text-xs">T:${r.t}</span>
              <span class="text-wh-muted font-mono text-xs">W:${machineWounds(r.w, r.casualties)}</span>
              ${r.as ? `<span class="text-blue-400 font-mono text-xs">\u{1F6E1}\uFE0FAS:${r.as}</span>` : ""}
              ${r.ward ? `<span class="text-purple-400 font-mono text-xs">\u{1F52E}Ward:${r.ward}</span>` : ""}
              ${r.regen ? `<span class="text-green-400 font-mono text-xs">\u{1F49A}Regen:${r.regen}</span>` : ""}
              ${r.mr ? `<span class="text-purple-400 font-mono text-xs">\u2728MR:${r.mr}</span>` : ""}
              ${r.hasEvasive ? '<span class="text-green-400 font-mono text-xs">\u{1F3C3}\u200D\u2640\uFE0FEvasive</span>' : ""}
              <span class="ml-auto flex items-center gap-2">${leadershipPill(r.ld, r.ldWithRanks, r.ldWithRanks ? "Leadership (Warband: + Rank Bonus)" : "Leadership")}${aidIcons(/** @type {any} */ (r))}</span>
            </div>
            ${r.id ? unitEffectLines(army, r.id) : ""}
            ${getStepInfo() && r.id ? unitChips(getStepInfo(), r.id) : ""}
            ${r.casualties && r.id ? renderCasualtyControls(r.id, r.casualties, { context: "shooting" }) : ""}
            </div>
            ${(r.chars || [])
              .map(
                (c) => `
              <div class="text-sm mt-3">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-wh-muted font-semibold">${c.name}${c.mount ? ` (${c.mount})` : ""}${roleIcons(unitOf(c.id) ?? {})}${unitOf(c.id) ? vowIcon(/** @type {any} */ (unitOf(c.id))) : ""}</span>
                  ${statRow(c.t, machineWounds(c.w, c.casualties), c.ld ?? null, c.as, c.mr, c.ward, c.regen, null, { line: false })}
                </div>
                ${c.casualties && c.id ? renderCasualtyControls(c.id, c.casualties, { character: true, context: "shooting" }) : ""}
              </div>`,
              )
              .join("")}
          </div>
        `,
          )
          .join("")}
      </div>
  `,
  );
}
