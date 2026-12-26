import {
  joinedCharacters,
  joinBlockers,
  canBeJoined,
  rulesOf,
} from "../core/rules/characters.js";
import {
  getCharacterAssignments,
  saveCharacterAssignments,
  saveFormationWidth,
} from "../state.js";
import { troopTypeEntry } from "../data/troop-types.js";
import { formationOf } from "../core/rules/formation.js";
import { blockRanks, firstBonus } from "../core/rules/ranks.js";
import {
  FORMATION_NAMES,
  formationNow,
  formationsOf,
} from "../core/rules/formations.js";
import { hasRule } from "../utils/rules.js";
import { navigate } from "../navigate.js";
import { renderSetupHeader, bindSetupHeaderEvents } from "./setup-header.js";
import { getCasters } from "../army.js";
import { getApp, renderScreen } from "./_app.js";
import { navFooter } from "./nav-footer.js";
import { byId, dataOf } from "../dom.js";
import { renderPanel } from "../widgets/render.js";
import { counter } from "../widgets/blocks.js";
import { rowOf } from "../core/views/row-view.js";
import { bindFormationModeButtons } from "../core/views/formation-mode.js";
import { screenFrame, screenTitle } from "../widgets/screen.js";
import { currentGame } from "../state.js";
import { isCharacter, troopTypeOf } from "../utils/unit-profile.js";

/**
 * A unit's magic items, as a muted line
 * @param {import("../types").Unit} unit
 * @returns {import("../widgets/types").Line[]}
 */
function itemLines(unit) {
  if (!unit.magicItems?.length) return [];
  return [
    { text: unit.magicItems.map((i) => i.name).join(", "), tint: "muted" },
  ];
}

/**
 * A character on its own
 * @param {import("../types").Unit} char
 * @returns {import("../widgets/types").RowView}
 */
function charRow(char) {
  return rowOf(char, { chips: [], lines: itemLines(char) });
}

/**
 * "+ Add character" on a unit: characters on their own, then those with
 * another unit (choosing one moves it here)
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} characters - all the army's characters
 * @param {(charId: string) => import("../types").Unit | null} unitOf - the
 *   unit a character has joined
 */
function renderAddCharacter(unit, characters, unitOf) {
  // a Lumbering unit is never joined: no list at all
  if (!canBeJoined(unit)) return "";
  const others = characters.filter((c) => unitOf(c.id)?.id !== unit.id);
  // who may not join this unit, and why (Loner, Fly, Lumbering…)
  const why = new Map(others.map((c) => [c.id, joinBlockers(c, unit)]));
  /** @param {string} id */
  const blockers = (id) => why.get(id) ?? [];
  const may = others.filter((c) => blockers(c.id).length === 0);
  const mayNot = others.filter((c) => blockers(c.id).length > 0);
  const alone = may.filter((c) => !unitOf(c.id));
  // each with the unit they're with now
  const elsewhere = may.flatMap((c) => {
    const host = unitOf(c.id);
    return host ? [{ c, host }] : [];
  });
  if (others.length === 0) return "";
  /** @param {import("../types").Unit} c @param {string} [where] */
  const option = (c, where = "") =>
    `<option value="${c.id}">${c.name}${c.isGeneral ? " (General)" : ""}${c.isBSB ? " (BSB)" : ""}${where}</option>`;
  return `
    <label class="sr-only" for="add-char-${unit.id}">Add a character to ${unit.name}</label>
    <select id="add-char-${unit.id}" data-add-char-to="${unit.id}"
      class="mt-1.5 w-full text-xs rounded border border-wh-border bg-wh-card text-wh-accent px-2 py-1.5">
      <option value="">+ Add character</option>
      ${alone.map((c) => option(c)).join("")}
      ${
        elsewhere.length
          ? `<optgroup label="Move from another unit">${elsewhere
              .map(({ c, host }) => option(c, ` \u2014 with ${host.name}`))
              .join("")}</optgroup>`
          : ""
      }
      ${
        mayNot.length
          ? `<optgroup label="Can't join this unit">${mayNot
              .map(
                (c) =>
                  `<option value="${c.id}" disabled>${c.name} \u2014 ${blockers(c.id).join(", ")}</option>`,
              )
              .join("")}</optgroup>`
          : ""
      }
    </select>`;
}

/**
 * A character with a unit, under it: Remove sends it off on its own
 * @param {import("../types").Unit} char
 * @returns {import("../widgets/types").RowView}
 */
function assignedRow(char) {
  return rowOf(char, {
    chips: [],
    lines: itemLines(char),
    bands: [
      {
        kind: "controls",
        counters: [],
        controls: [
          {
            label: "\u2715 Remove",
            data: { removeChar: char.id },
            title: `Remove ${char.name} from this unit`,
            look: "danger",
          },
        ],
        lines: [],
      },
    ],
  });
}

const CHIP = "text-[10px] rounded-full border px-1.5 py-px";
/**
 * The block as dots, one per model, rank by rank: the front rank (joined
 * characters in the middle of it) bright, ranks that count marked, ranks
 * too short to count faded. A Lance is drawn as its wedge.
 * @param {import("../core/types").Formation} f
 */
function renderFormationDots(f) {
  if (f.block) return renderBlockDots(f, f.block);
  const lance = f.mode === "lance";
  let bonusSoFar = 0;
  const rows = f.rankSizes.map((inRank, r) => {
    const counts = inRank >= f.perRank && (lance || f.width >= f.perRank);
    // in ranks the front rank doesn't add to the bonus; in a Lance every
    // rank with enough models does
    const adds = counts && (lance || r > 0) && bonusSoFar < f.max;
    if (adds) bonusSoFar++;
    const label = adds ? "+1" : r === 0 ? "front" : counts ? "" : "–";
    const firstChar = Math.floor((inRank - f.charactersInRanks) / 2);
    const dots = Array.from({ length: inRank }, (_, i) => {
      const isChar =
        r === 0 && i >= firstChar && i < firstChar + f.charactersInRanks;
      const look = isChar
        ? "bg-wh-text rounded-full"
        : r === 0
          ? "bg-wh-accent rounded-[2px]"
          : counts
            ? "bg-wh-accent-dim rounded-[2px]"
            : "border border-wh-border rounded-[2px]";
      return `<span class="w-2 h-2 ${look}"></span>`;
    }).join("");
    const row = lance
      ? `<span class="flex gap-[2px] justify-center">${dots}</span>`
      : `<span class="grid gap-[2px] justify-start" style="grid-template-columns: repeat(${f.width}, 0.5rem)">${dots}</span>`;
    return `
      <span class="text-[9px] font-mono text-right ${counts ? "text-wh-muted" : "text-wh-muted/50"}">${label}</span>
      ${row}`;
  });
  return `<div class="grid gap-x-2 gap-y-[2px] items-center overflow-x-auto ${lance ? "max-w-48" : ""}" style="grid-template-columns: auto 1fr" aria-hidden="true">${rows.join("")}</div>`;
}

/**
 * The ranks with a big base in the middle (a Cauldron of Blood, a
 * Screaming Bell): one grid, the base a single tile across the places it
 * fills, rank and file in the rest, characters in the front rank beside it
 * @param {import("../core/types").Formation} f
 * @param {NonNullable<import("../core/types").Formation["block"]>} block
 */
function renderBlockDots(f, block) {
  const start = Math.floor((f.width - block.files) / 2);
  const columns = Array.from({ length: f.width }, (_, c) => c);
  /** how far a column is from the base: characters stand next to it */
  const fromBlock = (/** @type {number} */ c) =>
    c < start ? start - c : c - (start + block.files) + 1;
  let bonusSoFar = 0;
  const cells = f.rankSizes.flatMap((places, r) => {
    const inBlock = r < block.ranks;
    // only the rank and file count: the base's places aren't theirs
    const models = places - (inBlock ? block.files : 0);
    const counts = models >= f.perRank && f.width >= f.perRank;
    const adds = counts && r > 0 && bonusSoFar < f.max;
    if (adds) bonusSoFar++;
    const label = adds ? "+1" : r === 0 ? "front" : counts ? "" : "–";
    const free = columns.filter(
      (c) => !inBlock || c < start || c >= start + block.files,
    );
    const filled = free.slice(0, models);
    const chars = new Set(
      r === 0
        ? [...filled]
            .sort((a, b) => fromBlock(a) - fromBlock(b) || a - b)
            .slice(0, f.charactersInRanks)
        : [],
    );
    return [
      `<span class="text-[9px] font-mono text-right leading-[0.5rem] mr-1.5 ${counts ? "text-wh-muted" : "text-wh-muted/50"}" style="grid-row: ${r + 1}; grid-column: 1">${label}</span>`,
      ...filled.map((c) => {
        const look = chars.has(c)
          ? "bg-wh-text rounded-full"
          : r === 0
            ? "bg-wh-accent rounded-[2px]"
            : counts
              ? "bg-wh-accent-dim rounded-[2px]"
              : "border border-wh-border rounded-[2px]";
        return `<span class="w-2 h-2 ${look}" style="grid-row: ${r + 1}; grid-column: ${c + 2}"></span>`;
      }),
    ];
  });
  const tile = `<span data-formation-block title="${block.name}: ${block.files} × ${block.ranks} places" class="bg-wh-accent/30 border border-wh-accent rounded-[2px]" style="grid-row: 1 / span ${block.ranks}; grid-column: ${start + 2} / span ${block.files}"></span>`;
  return `<div class="grid gap-[2px] items-center justify-start overflow-x-auto" style="grid-template-columns: auto repeat(${f.width}, 0.5rem); grid-auto-rows: 0.5rem" aria-hidden="true">${tile}${cells.join("")}</div>`;
}

/**
 * The formations a unit may adopt (Close Order | Lance, Open Order |
 * Skirmish), the one it's in picked; nothing if it has only one
 * @param {import("../types").Unit} unit
 */
function renderModeSwitch(unit) {
  const options = formationsOf(unit);
  if (options.length < 2) return "";
  const now = formationNow(unit, currentGame());
  return `<div class="inline-flex rounded border border-wh-border overflow-hidden" role="group" aria-label="Formation">${options
    .map((o) => {
      const on = o === now;
      return `<button type="button" data-formation-mode="${o}" data-unit="${unit.id}" aria-pressed="${on}"
      class="px-3 h-7 text-xs ${on ? "bg-wh-accent text-wh-bg font-semibold" : "text-wh-muted hover:text-wh-text"}">${FORMATION_NAMES[o]}</button>`;
    })
    .join("")}</div>`;
}

/**
 * What +1 takes: two ranks of perRank, or with a big base perRank beside
 * it in a rank (5 beside a Cauldron: xx ▮▮▮ xxx, 8 wide)
 * @param {import("../core/types").Formation} f
 */
function firstBonusHint(f) {
  const { models, width } = firstBonus(f, f.block);
  if (!f.block)
    return `Needs ${models} models in ranks of ${f.perRank} for +1.`;
  const left = Math.floor(f.perRank / 2);
  const row = `${"x".repeat(left)} ${"▮".repeat(f.block.files)} ${"x".repeat(f.perRank - left)}`;
  return `Needs ${models} models ${width} wide for +1: ${f.perRank} beside the ${f.block.name} in a rank (<span class="font-mono">${row}</span>).`;
}

/**
 * The formation: Ranks or Lance, the width (in ranks), the block, its Rank
 * Bonus, width suggestions and how many casualties it can take
 * @param {import("../types").Unit} unit
 * @param {import("../core/types").Formation} f
 */
function renderFormation(unit, f) {
  const lance = f.mode === "lance";
  const next = f.bonus - 1;
  const casualties =
    f.casualtiesBeforeDrop === 0
      ? `The first casualty drops it to +${next}.`
      : `Can lose ${f.casualtiesBeforeDrop} model${f.casualtiesBeforeDrop === 1 ? "" : "s"} before dropping to +${next}.`;

  if (lance) {
    // ranks of 1, 2, 3…: the first rank of perRank is rank perRank
    const needed = (f.perRank * (f.perRank + 1)) / 2;
    const hint =
      f.bonus === 0
        ? `Needs ${needed} models for +1 (a rank of ${f.perRank}).`
        : casualties;
    return `
    <div class="mt-2 space-y-1.5">
      ${renderModeSwitch(unit)}
      ${renderFormationDots(f)}
      <div class="text-xs font-mono text-wh-muted" data-formation-summary>Lance ${f.rankSizes.join("·")} · <span class="text-wh-phase-combat font-semibold">Rank Bonus +${f.bonus}</span> (max +${f.max})${f.lanceBonus ? ` · <span class="text-wh-phase-combat font-semibold">Lance +1</span>` : ""}</div>
      <div class="text-[11px] text-wh-muted border-l-2 border-wh-accent-dim pl-2">${hint}</div>
    </div>`;
  }

  // a big base: the ranks beside it short of perRank rank and file
  const besideShort = f.block != null && f.width - f.block.files < f.perRank;
  const rearShort = f.ranks > f.countingRanks && f.width >= f.perRank;
  const note =
    f.width < f.perRank
      ? ` · under ${f.perRank} wide, no ranks count`
      : besideShort && f.block
        ? ` · ranks beside the ${f.block.name} don't count`
        : rearShort
          ? " · rear rank doesn't count"
          : "";
  // suggestions only when there's a Rank Bonus to be had
  const deepest = f.perRank;
  const canClaim = blockRanks(f.models, deepest, f, f.block).bonus > 0;
  const suggestions = !canClaim
    ? []
    : [
        { width: deepest, label: "deepest" },
        ...(f.widestAtBest !== deepest
          ? [{ width: f.widestAtBest, label: "widest at best bonus" }]
          : []),
      ];
  const hint = f.bonus === 0 ? firstBonusHint(f) : casualties;
  return `
    <div class="mt-2 space-y-1.5">
      ${renderModeSwitch(unit)}
      <div class="text-xs text-wh-muted">${counter({
        label: "Models wide",
        value: f.width,
        minus: { widthUnit: unit.id, delta: "-1" },
        plus: { widthUnit: unit.id, delta: "1" },
        aria: { minus: "Narrower", plus: "Wider" },
      })}</div>
      ${renderFormationDots(f)}
      <div class="text-xs font-mono text-wh-muted" data-formation-summary>${f.width} wide × ${f.ranks} rank${f.ranks === 1 ? "" : "s"}${note} · <span class="text-wh-phase-combat font-semibold">Rank Bonus +${f.bonus}</span> (max +${f.max})${f.block ? ` · ${f.block.name} fills ${f.block.files * f.block.ranks} places` : ""}</div>
      <div class="flex gap-1.5 flex-wrap">
        ${suggestions
          .map(
            (s) =>
              `<button type="button" class="text-[11px] font-mono rounded border px-2 py-0.5 ${s.width === f.width ? "border-wh-accent text-wh-accent" : "border-wh-border text-wh-text hover:border-wh-accent"}" data-set-width="${s.width}" data-unit="${unit.id}" aria-pressed="${s.width === f.width}">${s.width} wide · ${s.label}</button>`,
          )
          .join("")}
      </div>
      <div class="text-[11px] text-wh-muted border-l-2 border-wh-accent-dim pl-2">${hint}</div>
    </div>`;
}

/**
 * Troop type and the rules ranks affect
 * @param {import("../types").Unit} unit
 */
function renderRankChips(unit) {
  const troopType = troopTypeOf(unit);
  // the type matters here for its ranks: named for those that have them
  const entry = troopTypeEntry(troopType);
  const type = entry?.rankBonus ? entry.name : null;
  return [
    type
      ? `<span class="${CHIP} border-wh-border text-wh-muted">${type}</span>`
      : "",
    ...["Horde", "Warband"]
      .filter((rule) => hasRule(unit, rule.toLowerCase()))
      .map(
        (rule) =>
          `<span class="${CHIP} border-wh-accent/40 text-wh-accent">${rule}</span>`,
      ),
  ].join("");
}

/**
 * The unit's rules that only let characters with the same rule join it
 * (Khainite, Loner), when one of the army's doesn't have it; none for a
 * unit no one joins, or one that names its own (Flagellants)
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} characters - all the army's
 * @returns {import("../widgets/types").Line[]}
 */
function joinLimitLines(unit, characters) {
  const rules = rulesOf(unit);
  if (!canBeJoined(unit) || rules.some((r) => r.joinRules?.admits)) return [];
  return rules
    .filter(
      (r) =>
        (r.joining === "unit" || r.joining === "both") &&
        characters.some((c) => !rulesOf(c).some((own) => own.id === r.id)),
    )
    .map((r) => ({
      text: `<span data-join-limit>${r.displayName}: only characters with this rule may join</span>`,
      tint: "muted",
    }));
}

/**
 * A unit's row: its troop type and rank rules, who may join, items, "+ Add character",
 * its formation (the switch, width, the block as dots, its Rank Bonus),
 * then the characters with it
 * @param {import("../types").Unit} unit
 * @param {import("../types").Unit[]} assignedChars
 * @param {object} p
 * @param {string} p.addCharacter - the unit's "+ Add character" control
 * @param {import("../widgets/types").Line[]} p.limits - who may join it
 * @returns {import("../widgets/types").RowView}
 */
function unitRow(unit, assignedChars, { addCharacter, limits }) {
  const formation = formationOf(
    unit,
    assignedChars,
    { atStart: true },
    currentGame(),
  );
  const chips = formation ? renderRankChips(unit) : "";
  // the formation is this screen's own drawing: a band of its own
  const drawing = formation
    ? renderFormation(unit, formation)
    : // no ranks to count (Skirmishers): what it may switch to
      renderModeSwitch(unit)
      ? `<div class="space-y-1.5">${renderModeSwitch(unit)}<div class="text-xs font-mono text-wh-muted">${FORMATION_NAMES[formationNow(unit, currentGame()) ?? ""] ?? ""} · no Rank Bonus</div></div>`
      : "";
  return rowOf(unit, {
    chips: [],
    lines: [
      ...(chips
        ? [{ text: `<span class="flex gap-1.5 flex-wrap">${chips}</span>` }]
        : []),
      ...limits,
      ...itemLines(unit),
    ],
    bands: [
      ...(addCharacter
        ? [{ kind: /** @type {const} */ ("html"), html: addCharacter }]
        : []),
      ...(drawing
        ? [{ kind: /** @type {const} */ ("html"), html: drawing }]
        : []),
    ],
    joined: assignedChars.map(assignedRow),
  });
}

/**
 * @param {import("../types").Army} army
 */
export function renderUnitAssignmentScreen(army) {
  renderScreen(() => {
    const { isJoined, joinedTo } = joinedCharacters(
      army,
      { keepDestroyed: true },
      currentGame(),
    );

    const characters = army.units.filter(isCharacter);
    const regularUnits = army.units.filter((u) => !isCharacter(u));
    const unassignedChars = characters.filter((c) => !isJoined(c.id));
    const assignments = getCharacterAssignments();
    /** @param {string} charId */
    const unitOf = (charId) =>
      regularUnits.find((u) => u.id === assignments[charId]) ?? null;

    getApp().innerHTML = `
      ${screenFrame({
        header: renderSetupHeader(army, "characters"),
        main: `
          ${screenTitle("Formations", "How wide each unit is deployed, for its Rank Bonus, and which characters join it.")}
          <div id="solo-chars">${renderPanel({
            colour: "phase",
            title: "Characters on their own",
            rows: unassignedChars.map(charRow),
          })}</div>
          <div id="units-list">${renderPanel({
            colour: "phase",
            title: "Units",
            rows: regularUnits.map((unit) =>
              unitRow(unit, joinedTo(unit.id), {
                addCharacter: renderAddCharacter(unit, characters, unitOf),
                limits: joinLimitLines(unit, characters),
              }),
            ),
          })}</div>
        `,
        footer: navFooter(),
      })}
    `;

    bindFormationsScreen(army);
    bindSetupHeaderEvents();

    byId("prev-btn").addEventListener("click", () => {
      if (getCasters(army).length > 0) {
        navigate("/spell-selection");
      } else {
        navigate("/army");
      }
    });

    byId("next-btn").addEventListener("click", () => {
      navigate("/scenario-setup");
    });
  });
}

/**
 * Adding and removing characters, and unit widths
 * @param {import("../types").Army} army
 */
function bindFormationsScreen(army) {
  /** @type {NodeListOf<HTMLSelectElement>} */ (
    document.querySelectorAll("[data-add-char-to]")
  ).forEach((select) => {
    select.addEventListener("change", () => {
      if (!select.value) return;
      saveCharacterAssignments({
        ...getCharacterAssignments(),
        [select.value]: dataOf(select, "addCharTo"),
      });
      renderUnitAssignmentScreen(army);
    });
  });

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-width-unit]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const unit = army.units.find((u) => u.id === btn.dataset.widthUnit);
      // with its characters: a big base sets the narrowest it can be
      const joined = unit
        ? joinedCharacters(
            army,
            { keepDestroyed: true },
            currentGame(),
          ).joinedTo(unit.id)
        : [];
      const f =
        unit && formationOf(unit, joined, { atStart: true }, currentGame());
      if (!f) return;
      const width = f.width + Number(btn.dataset.delta);
      // one rank at most: every model, and the block's places
      const widest = f.startModels + (f.block?.files ?? 0);
      if (width < (f.block?.files ?? 1) || width > widest) return;
      saveFormationWidth(unit.id, width);
      renderUnitAssignmentScreen(army);
    });
  });

  bindFormationModeButtons(() => renderUnitAssignmentScreen(army));

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-set-width]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      saveFormationWidth(dataOf(btn, "unit"), Number(dataOf(btn, "setWidth")));
      renderUnitAssignmentScreen(army);
    });
  });

  /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("[data-remove-char]")
  ).forEach((btn) => {
    btn.addEventListener("click", () => {
      const assignments = getCharacterAssignments();
      delete assignments[dataOf(btn, "removeChar")];
      saveCharacterAssignments(assignments);
      renderUnitAssignmentScreen(army);
    });
  });
}
